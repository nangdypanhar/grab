import { Injectable, Logger } from '@nestjs/common';
import { buffer } from 'node:stream/consumers';
import { MoreThan } from 'typeorm';
import { ConfigService } from '../company-config/config.service.js';
import { Db, type Actor } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import { DocumentsService } from '../documents/documents.service.js';
import { CasesService } from '../proposals/cases.service.js';
import { ProposalEvent } from '../proposals/event.entity.js';
import { evidenceSeqOf } from '../proposals/history.js';
import {
  EvaluationAdapters,
  EvaluationError,
  type EvaluationResult,
} from './contracts.js';
import { evaluate } from './pipeline.js';
import { EvaluationRun } from './run.entity.js';

export interface WorkerLimits {
  timeoutMs: number;
  /* Longer than the timeout, so a live worker never loses its own claim */
  leaseMs: number;
  maxAttempts: number;
  backoffMs: number;
}
export const WORKER_LIMITS: WorkerLimits = {
  timeoutMs: 60_000,
  leaseMs: 120_000,
  maxAttempts: 3,
  backoffMs: 30_000,
};

/* Another attempt cannot change these */
const FINAL = ['unavailable', 'input_missing'];

/* The worker is nobody: the policies give its role what it needs inside one company */
const workerOf = (companyId: string): Actor => ({
  companyId,
  userId: '00000000-0000-0000-0000-000000000000',
  role: 'worker',
});

@Injectable()
export class WorkerService {
  private readonly logger = new Logger('Evaluation');

  constructor(
    private readonly db: Db,
    private readonly cases: CasesService,
    private readonly configs: ConfigService,
    private readonly documents: DocumentsService,
    private readonly adapters: EvaluationAdapters,
  ) {}

  /** Takes at most one run of one company and works on it. False: there was nothing to do. */
  async runOnce(companyId: string, limits: WorkerLimits = WORKER_LIMITS) {
    const actor = workerOf(companyId);
    const run = await this.claim(actor, limits);
    if (!run) return false;
    try {
      const result = await this.work(actor, run, limits);
      await this.complete(actor, run, result);
    } catch (error) {
      await this.fail(actor, run, error, limits);
    }
    return true;
  }

  /* A short transaction: the row lock only covers the claim, the lease covers the work */
  claim(actor: Actor, limits: WorkerLimits) {
    return this.db.as(actor, async (em) => {
      const runs = em.getRepository(EvaluationRun);
      for (;;) {
        const run = await runs
          .createQueryBuilder('run')
          .where('run.company_id = :companyId', { companyId: actor.companyId })
          .andWhere(
            `((run.status = 'queued' AND run.available_at <= now())
              OR (run.status = 'running' AND run.lease_until < now()))`,
          )
          .orderBy('run.createdAt')
          .limit(1)
          .setLock('pessimistic_write')
          .setOnLocked('skip_locked')
          .getOne();
        if (!run) return null;
        if (run.attempts >= limits.maxAttempts) {
          // Workers kept dying on it. Stop offering it around
          await runs.update(
            { id: run.id },
            {
              status: 'failed',
              errorCode: 'abandoned',
              leaseUntil: null,
              claimId: null,
              finishedAt: new Date(),
            },
          );
          continue;
        }
        const claim = {
          status: 'running' as const,
          claimId: crypto.randomUUID(),
          attempts: run.attempts + 1,
          leaseUntil: new Date(Date.now() + limits.leaseMs),
          startedAt: new Date(),
          errorCode: null,
        };
        await runs.update({ id: run.id }, claim);
        return Object.assign(run, claim);
      }
    });
  }

  /* No lock is held here: reading storage and calling a provider take as long as they take */
  private async work(actor: Actor, run: EvaluationRun, limits: WorkerLimits) {
    const { document, config } = await this.db.as(actor, async (em) => ({
      document: await em
        .getRepository(StoredDocument)
        .findOneByOrFail({ id: run.documentId }),
      config: await this.configs.byId(em, actor.companyId, run.configVersionId),
    }));
    const signal = AbortSignal.timeout(limits.timeoutMs);
    const out = new Promise<never>((_, reject) =>
      signal.addEventListener('abort', () =>
        reject(new EvaluationError('timeout')),
      ),
    );
    const job = async () => {
      let pdf: Buffer;
      try {
        pdf = await buffer(
          (await this.documents.open(actor, document.id)).body,
        );
      } catch {
        throw new EvaluationError('input_missing');
      }
      return evaluate(this.adapters, pdf, config, {
        runId: run.id,
        documentId: document.id,
        documentVersion: document.version!,
        configVersion: config.version,
        evidenceSeq: run.evidenceSeq,
        signal,
      });
    };
    return Promise.race([job(), out]);
  }

  /* The result and its one history entry, together, and only for the current claim */
  async complete(actor: Actor, run: EvaluationRun, result: EvaluationResult) {
    await this.db.as(actor, async (em) => {
      await this.cases.lock(em, actor, run.proposalId);
      const runs = em.getRepository(EvaluationRun);
      const documents = await em.getRepository(StoredDocument).find({
        where: {
          companyId: actor.companyId,
          proposalId: run.proposalId,
          state: 'ready',
        },
        order: { version: 'DESC' },
      });
      const events = await this.cases.history(
        em,
        actor.companyId,
        run.proposalId,
      );
      const stale =
        documents[0].id !== run.documentId ||
        evidenceSeqOf(events, documents[0]) !== run.evidenceSeq;
      // A run asked for later has already answered: this one must not take its place
      const superseded = await runs.existsBy({
        companyId: actor.companyId,
        proposalId: run.proposalId,
        status: 'succeeded',
        createdAt: MoreThan(run.createdAt),
      });
      const score = result.evaluation.score;
      const { affected } = await runs.update(
        { id: run.id, claimId: run.claimId!, status: 'running' },
        {
          status: 'succeeded',
          score,
          result: result as never,
          stale: stale || superseded,
          leaseUntil: null,
          finishedAt: new Date(),
        },
      );
      if (!affected) return;
      await em.getRepository(ProposalEvent).insert({
        companyId: actor.companyId,
        proposalId: run.proposalId,
        type: 'analysis',
        actorId: run.requestedBy,
        actorRole: 'reviewer',
        actorName: run.requestedByName,
        at: new Date(),
        evaluationRunId: run.id,
        data: {
          by: 'worker',
          analysisId: run.id,
          score,
          documentVersion: documents.find((d) => d.id === run.documentId)!
            .version,
          basedOn: run.evidenceSeq,
          superseded,
        } as Record<string, any>,
      });
    });
  }

  private async fail(
    actor: Actor,
    run: EvaluationRun,
    error: unknown,
    limits: WorkerLimits,
  ) {
    const code =
      error instanceof EvaluationError ? error.code : 'provider_error';
    const retry = !FINAL.includes(code) && run.attempts < limits.maxAttempts;
    // The code only: a provider's message may quote the proposal
    this.logger.warn(
      `Run ${run.id} attempt ${run.attempts} failed: ${code}, ${retry ? 'will retry' : 'gave up'}`,
    );
    await this.db.as(actor, (em) =>
      em.getRepository(EvaluationRun).update(
        { id: run.id, claimId: run.claimId!, status: 'running' },
        {
          status: retry ? 'queued' : 'failed',
          errorCode: code,
          availableAt: new Date(
            Date.now() + limits.backoffMs * 2 ** (run.attempts - 1),
          ),
          leaseUntil: null,
          claimId: null,
          finishedAt: retry ? null : new Date(),
        },
      ),
    );
  }
}
