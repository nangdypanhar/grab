import { ConflictException, Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { z } from 'zod';
import { Db } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import {
  documentView,
  DocumentsService,
} from '../documents/documents.service.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { ProposalDraft } from './draft.entity.js';
import type { draftPatchSchema } from './schemas.js';

@Injectable()
export class DraftsService {
  constructor(
    private readonly db: Db,
    private readonly documents: DocumentsService,
  ) {}

  read(user: SessionUser) {
    return this.db.as(user, async (em) => {
      const draft = await em.getRepository(ProposalDraft).findOneBy({
        companyId: user.companyId,
        ownerId: user.userId,
      });
      return draft ? this.view(em, draft) : null;
    });
  }

  save(user: SessionUser, changes: z.infer<typeof draftPatchSchema>) {
    return this.db.as(user, async (em) => {
      const drafts = em.getRepository(ProposalDraft);
      const own = { companyId: user.companyId, ownerId: user.userId };
      // The first save names the draft. Two first saves at once still make one
      // A draft that is being sent is still visible until that commits. Waiting on it below,
      // not inserting beside it, is what stops this save from bringing it back
      if (!(await drafts.existsBy(own)))
        await drafts
          .createQueryBuilder()
          .insert()
          .values({ ...own, submissionId: crypto.randomUUID() })
          .orIgnore()
          .execute();
      const draft = await drafts.findOne({
        where: own,
        lock: { mode: 'pessimistic_write' },
      });
      // It was sent while this save waited for it
      if (!draft)
        throw new ConflictException(
          'This proposal was already sent. Reload the page',
        );
      if (changes.contact)
        draft.contact = { ...draft.contact, ...changes.contact };
      if (changes.document === null) draft.documentId = null;
      else if (changes.document) {
        const { id, name, size } = changes.document;
        const stored = await this.documents.lockEligible(em, user, id);
        if (stored.originalName !== name || stored.byteSize !== size)
          throw new ConflictException(
            'This file does not match what was uploaded. Attach it again',
          );
        draft.documentId = stored.id;
      }
      await drafts.update(
        { id: draft.id },
        { contact: draft.contact, documentId: draft.documentId },
      );
      return this.view(em, draft);
    });
  }

  private async view(em: EntityManager, draft: ProposalDraft) {
    const stored =
      draft.documentId &&
      (await em
        .getRepository(StoredDocument)
        .findOneBy({ id: draft.documentId, state: 'ready' }));
    return {
      submissionId: draft.submissionId,
      contact: draft.contact,
      document: stored ? documentView(stored) : null,
    };
  }
}
