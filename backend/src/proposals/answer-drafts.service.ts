import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { Db } from '../database/db.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { AnswerDraft } from './answer-draft.entity.js';

export const answerDraftPatchSchema = z.strictObject({
  askedId: z.string().max(255),
  answers: z.array(z.string().max(4000)),
});

function view(draft: AnswerDraft) {
  return {
    askedId: draft.askedId,
    answers: draft.answers,
    document: null,
    savedAt: draft.updatedAt.toISOString(),
  };
}

@Injectable()
export class AnswerDraftsService {
  constructor(private readonly db: Db) {}

  read(user: SessionUser, proposalId: string) {
    return this.db.as(user, async (em) => {
      const draft = await em.getRepository(AnswerDraft).findOneBy({
        companyId: user.companyId,
        ownerId: user.userId,
        proposalId,
      });
      return draft ? view(draft) : null;
    });
  }

  save(
    user: SessionUser,
    proposalId: string,
    changes: z.infer<typeof answerDraftPatchSchema>,
  ) {
    return this.db.as(user, async (em) => {
      const repo = em.getRepository(AnswerDraft);
      const where = {
        companyId: user.companyId,
        ownerId: user.userId,
        proposalId,
      };
      let draft = await repo.findOneBy(where);
      if (!draft) {
        draft = repo.create({
          ...where,
          askedId: changes.askedId,
          answers: changes.answers,
        });
        await repo.save(draft);
      } else {
        draft.askedId = changes.askedId;
        draft.answers = changes.answers;
        await repo.save(draft);
      }
      return view(draft);
    });
  }

  remove(user: SessionUser, proposalId: string) {
    return this.db.as(user, async (em) => {
      await em.getRepository(AnswerDraft).delete({
        companyId: user.companyId,
        ownerId: user.userId,
        proposalId,
      });
    });
  }
}
