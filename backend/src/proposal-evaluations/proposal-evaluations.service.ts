import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Db } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import { StorageDisk } from '../documents/file-store.js';
import type { SessionUser } from '../identity/sessions.service.js';
import {
  AiEngineClient,
  AiEngineError,
  type ProposalFile,
} from './ai-engine.client.js';
import { ProposalEvaluation } from './proposal-evaluation.entity.js';

@Injectable()
export class ProposalEvaluationsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProposalEvaluationsService.name);
  private queue: Promise<void> = Promise.resolve();

  constructor(
    @InjectRepository(ProposalEvaluation)
    private readonly evaluations: Repository<ProposalEvaluation>,
    private readonly db: Db,
    private readonly engine: AiEngineClient,
    private readonly http: HttpAdapterHost,
    private readonly storage: StorageDisk,
  ) {}

  // The queue is in memory, so anything unfinished when the API stopped will never finish.
  async onApplicationBootstrap() {
    // The worker starts the same modules without a server, while the API is still busy
    if (!this.http.httpAdapter) return;
    await this.evaluations.update(
      { status: 'processing' },
      {
        status: 'failed',
        error:
          'The server restarted before this finished. Upload the document again.',
        finishedAt: new Date(),
      },
    );
  }

  /** Saves the evaluation and returns at once; the AI work takes minutes and runs in the background. */
  async start(
    file: ProposalFile,
    proposalId?: string,
  ): Promise<ProposalEvaluationResponse> {
    const evaluation = await this.evaluations.save(
      this.evaluations.create({
        fileName: file.originalname,
        proposalId: proposalId ?? null,
      }),
    );
    this.queue = this.queue.then(() => this.run(evaluation.id, file));
    return toResponse(evaluation);
  }

  async findForStaff(
    user: SessionUser,
    id: string,
  ): Promise<ProposalEvaluationResponse> {
    const evaluation = await this.byId(id);
    if (evaluation.proposalId)
      await this.documentOf(user, evaluation.proposalId);
    return toResponse(evaluation);
  }

  private async byId(id: string) {
    const evaluation = await this.evaluations.findOneBy({ id });
    if (!evaluation) throw new NotFoundException('Evaluation not found');
    return evaluation;
  }

  /** The latest evaluation of a proposal of the caller's company, or null when it never had one. */
  async findByProposal(
    user: SessionUser,
    proposalId: string,
  ): Promise<ProposalEvaluationResponse | null> {
    await this.documentOf(user, proposalId);
    const evaluation = await this.latest(proposalId);
    return evaluation ? toResponse(evaluation) : null;
  }

  /** Evaluates a proposal that has no evaluation yet, or whose last one failed. */
  async runForProposal(
    user: SessionUser,
    proposalId: string,
  ): Promise<ProposalEvaluationResponse> {
    const document = await this.documentOf(user, proposalId);
    const existing = await this.latest(proposalId);
    if (existing && existing.status !== 'failed') return toResponse(existing);

    // Read the file first: if that fails, nothing is left behind as processing
    const file = await this.read(document);
    if (!existing) return this.start(file, proposalId);

    // Only one of two retries at the same time finds it failed
    const { affected } = await this.evaluations.update(
      { id: existing.id, status: 'failed' },
      { status: 'processing', error: null, finishedAt: null },
    );
    if (affected)
      this.queue = this.queue.then(() => this.run(existing.id, file));
    return toResponse(await this.byId(existing.id));
  }

  private latest(proposalId: string) {
    return this.evaluations.findOne({
      where: { proposalId },
      order: { createdAt: 'DESC' },
    });
  }

  // Evaluations belong to no company, so the access check is on the document of the proposal
  private async documentOf(user: SessionUser, proposalId: string) {
    const document = await this.db.as(user, (em) =>
      em.getRepository(StoredDocument).findOne({
        where: { companyId: user.companyId, proposalId, state: 'ready' },
        order: { version: 'DESC' },
      }),
    );
    if (!document) throw new NotFoundException('Proposal not found');
    return document;
  }

  private async read(document: StoredDocument): Promise<ProposalFile> {
    const { body } = await this.storage.get(document.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of body) chunks.push(Buffer.from(chunk));
    return {
      originalname: document.originalName,
      buffer: Buffer.concat(chunks),
    };
  }

  // Must never reject: that would stop every evaluation queued after this one.
  private async run(id: string, file: ProposalFile) {
    try {
      const { information, evaluation } = await this.engine.evaluate(file);
      await this.evaluations.update(
        { id },
        {
          status: 'completed',
          information,
          evaluation,
          error: null,
          finishedAt: new Date(),
        },
      );
    } catch (error) {
      this.logger.error(`Evaluation ${id} failed`, error);
      await this.evaluations
        .update(
          { id },
          {
            status: 'failed',
            error:
              error instanceof AiEngineError
                ? error.message
                : 'The document could not be evaluated.',
            finishedAt: new Date(),
          },
        )
        .catch((cause: unknown) =>
          this.logger.error(`Could not save the failure of ${id}`, cause),
        );
    }
  }
}

export type ProposalEvaluationResponse = ReturnType<typeof toResponse>;

function toResponse(row: ProposalEvaluation) {
  return {
    id: row.id,
    fileName: row.fileName,
    status: row.status,
    information: row.information ?? null,
    evaluation: row.evaluation ?? null,
    error: row.error ?? null,
    createdAt: row.createdAt,
    finishedAt: row.finishedAt ?? null,
  };
}
