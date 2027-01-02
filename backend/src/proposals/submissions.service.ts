import { ConflictException, Injectable, Logger } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { z } from 'zod';
import { Db, isUniqueViolation } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import { DocumentsService } from '../documents/documents.service.js';
import { StorageDisk } from '../documents/file-store.js';
import type { Portal } from '../identity/portal.service.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { ProposalEvaluationsService } from '../proposal-evaluations/proposal-evaluations.service.js';
import { CasesService } from './cases.service.js';
import { ProposalDraft } from './draft.entity.js';
import { ProposalEvent } from './event.entity.js';
import { fingerprint } from './fingerprint.js';
import { Proposal } from './proposal.entity.js';
import type { submissionSchema } from './schemas.js';

type Submission = z.infer<typeof submissionSchema>;

const CHANGED = 'This draft has changed. Reload the page and send it again';

export const nameFromFile = (file: string) =>
  file
    .replace(/\.pdf$/i, '')
    .replace(/_/g, ' ')
    .trim() || 'Proposal';

@Injectable()
export class SubmissionsService {
  private readonly logger = new Logger('Submissions');

  constructor(
    private readonly db: Db,
    private readonly documents: DocumentsService,
    private readonly cases: CasesService,
    private readonly evaluations: ProposalEvaluationsService,
    private readonly fileStore: StorageDisk,
  ) {}

  async submit(user: SessionUser, portal: Portal, body: Submission) {
    const request = fingerprint(body);
    try {
      return await this.db.as(user, (em) =>
        this.store(em, user, portal, body, request),
      );
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // The same submission arrived twice at once and the other one won
      return this.db.as(user, async (em) => {
        const sent = await this.find(em, user, body.submissionId, request);
        if (!sent) throw error;
        return sent;
      });
    }
  }

  /* The case of an earlier send with this key, if there is one */
  private async find(
    em: EntityManager,
    user: SessionUser,
    submissionId: string,
    request: string,
  ) {
    const sent = await em.getRepository(Proposal).findOneBy({
      companyId: user.companyId,
      ownerId: user.userId,
      submissionId,
    });
    if (!sent) return null;
    if (sent.requestFingerprint !== request)
      throw new ConflictException(
        'This proposal was already sent with other details',
      );
    return this.cases.view(em, user, sent.id);
  }

  private async store(
    em: EntityManager,
    user: SessionUser,
    portal: Portal,
    body: Submission,
    request: string,
  ) {
    const earlier = await this.find(em, user, body.submissionId, request);
    if (earlier) return earlier;

    const draft = await em.getRepository(ProposalDraft).findOne({
      where: { companyId: user.companyId, ownerId: user.userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (
      draft?.submissionId !== body.submissionId ||
      draft.documentId !== body.document.id
    ) {
      // A twin of this request may have used up the draft while this one waited for it
      const sent = await this.find(em, user, body.submissionId, request);
      if (sent) return sent;
      throw new ConflictException(CHANGED);
    }
    const stored = await this.documents.lockEligible(
      em,
      user,
      body.document.id,
    );
    if (
      stored.originalName !== body.document.name ||
      stored.byteSize !== body.document.size
    )
      throw new ConflictException(CHANGED);

    const id = crypto.randomUUID();
    const [{ n }] = await em.query(
      `SELECT nextval('app_private.proposal_ref') AS n`,
    );
    const { org, ...contact } = body.contact;
    const submittedAt = new Date();
    await em.getRepository(Proposal).insert({
      id,
      companyId: user.companyId,
      ownerId: user.userId,
      submissionId: body.submissionId,
      requestFingerprint: request,
      ref: `${portal.referencePrefix}-${n}`,
      name: nameFromFile(stored.originalName),
      org,
      contact,
      submittedAt,
    });
    await em
      .getRepository(StoredDocument)
      .update({ id: stored.id }, { proposalId: id, version: 1 });
    await em.getRepository(ProposalEvent).insert({
      companyId: user.companyId,
      proposalId: id,
      type: 'sent',
      actorId: user.userId,
      actorRole: 'organizer',
      actorName: user.name,
      at: submittedAt,
      documentId: stored.id,
    });
    await em.getRepository(ProposalDraft).delete({ id: draft.id });
    const view = await this.cases.view(em, user, id);
    this.triggerEvaluation(id, stored).catch((error) =>
      this.logger.error(`AI evaluation trigger failed: ${(error as Error).message}`),
    );
    return view;
  }

  private async triggerEvaluation(proposalId: string, document: StoredDocument) {
    const { body } = await this.fileStore.get(document.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of body) chunks.push(Buffer.from(chunk));
    await this.evaluations.start(
      { originalname: document.originalName, buffer: Buffer.concat(chunks) },
      proposalId,
    );
  }
}
