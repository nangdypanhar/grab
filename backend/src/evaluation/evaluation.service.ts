import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { In } from 'typeorm';
import { ConfigService } from '../company-config/config.service.js';
import { Db, isStaff, type Actor } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { CasesService } from '../proposals/cases.service.js';
import { evidenceSeqOf } from '../proposals/history.js';
import { EvaluationRun } from './run.entity.js';

/**
 * Asking for an evaluation and reading it, for staff. No route calls this yet: the browser
 * contract waits for the AI team (step 07B).
 */
@Injectable()
export class EvaluationService {
  constructor(
    private readonly db: Db,
    private readonly cases: CasesService,
    private readonly configs: ConfigService,
  ) {}

  private staffOnly(actor: Actor) {
    // "Not found", so an organizer learns nothing about runs
    if (!isStaff(actor)) throw new NotFoundException();
  }

  /** Queues the current PDF under the current policy. An identical active run is reused. */
  queue(user: SessionUser, proposalId: string, documentVersion: number) {
    this.staffOnly(user);
    return this.db.as(user, async (em) => {
      await this.cases.lock(em, user, proposalId);
      const current = await em.getRepository(StoredDocument).findOne({
        where: { companyId: user.companyId, proposalId, state: 'ready' },
        order: { version: 'DESC' },
      });
      if (!current) throw new NotFoundException();
      if (current.version !== documentVersion)
        throw new ConflictException(
          'There is a newer version of this proposal. Reload before you analyse it',
        );
      const config = await this.configs.current(em, user.companyId);
      const events = await this.cases.history(em, user.companyId, proposalId);
      const input = {
        companyId: user.companyId,
        proposalId,
        documentId: current.id,
        configVersionId: config.id,
        evidenceSeq: evidenceSeqOf(events, current),
      };
      const runs = em.getRepository(EvaluationRun);
      const active = await runs.findOneBy({
        ...input,
        status: In(['queued', 'running']),
      });
      if (active) return { analysisId: active.id, status: active.status };
      const id = crypto.randomUUID();
      await runs.insert({
        ...input,
        id,
        requestedBy: user.userId,
        requestedByName: user.name,
      });
      return { analysisId: id, status: 'queued' as const };
    });
  }

  getRun(user: SessionUser, proposalId: string, runId: string) {
    this.staffOnly(user);
    return this.db.as(user, async (em) => {
      const run = await em
        .getRepository(EvaluationRun)
        .findOneBy({ companyId: user.companyId, proposalId, id: runId });
      if (!run) throw new NotFoundException();
      const config = await this.configs.byId(
        em,
        user.companyId,
        run.configVersionId,
      );
      const { version } = await em
        .getRepository(StoredDocument)
        .findOneByOrFail({ id: run.documentId });
      return {
        analysisId: run.id,
        status: run.status,
        score: run.score,
        stale: run.stale,
        errorCode: run.errorCode,
        documentVersion: version!,
        configVersion: config.version,
        criteria: config.criteria,
        result: run.result,
      };
    });
  }
}
