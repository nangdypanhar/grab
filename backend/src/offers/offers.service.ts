import {
  ConflictException,
  Injectable,
  type OnModuleInit,
} from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { z } from 'zod';
import { ConfigService } from '../company-config/config.service.js';
import { Db } from '../database/db.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { CasesService } from '../proposals/cases.service.js';
import {
  CommandsService,
  MOVED_ON,
  type CommandContext,
} from '../proposals/commands.service.js';
import { stageOf } from '../proposals/history.js';
import type { OfferSnapshot } from '../proposals/view.js';
import { Offer } from './offer.entity.js';
import { checkOffer, sentTerms } from './policy.js';
import {
  acceptSchema,
  changesSchema,
  refuseSchema,
  sendSchema,
  type draftSchema,
} from './schemas.js';

type Draft = z.infer<typeof draftSchema>;
const kindOf = (own: boolean) =>
  (own ? 'own' : 'suggested') as 'own' | 'suggested';

export const snapshot = (row: Offer): OfferSnapshot => ({
  id: row.id,
  version: row.version!,
  at: row.sentAt!.toISOString(),
  parts: row.terms.parts,
  duties: row.terms.duties,
  note: row.terms.note,
  total: row.total!,
  labels: row.terms.labels,
});

@Injectable()
export class OffersService implements OnModuleInit {
  constructor(
    private readonly db: Db,
    private readonly cases: CasesService,
    private readonly commands: CommandsService,
    private readonly configs: ConfigService,
  ) {}

  onModuleInit() {
    this.cases.provideOffers(async (em, proposalIds) =>
      (
        await em
          .getRepository(Offer)
          .findBy({ proposalId: In(proposalIds), kind: 'sent' })
      ).map(snapshot),
    );
    this.commands.register({
      type: 'offer',
      by: 'reviewer',
      from: ['new', 'asked', 'replied', 'changes', 'offer'],
      schema: sendSchema,
      run: (context, data) => this.send(context, data),
    });
    const answer = { by: 'organizer' as const, from: ['offer' as const] };
    this.commands.register({
      ...answer,
      type: 'changes',
      schema: changesSchema,
      run: async (context, data) => this.answer(context, data),
    });
    this.commands.register({
      ...answer,
      type: 'accepted',
      schema: acceptSchema,
      run: async (context, data) => this.answer(context, data),
    });
    this.commands.register({
      ...answer,
      type: 'declined',
      schema: refuseSchema,
      run: async (context, { offerId, text }) =>
        this.answer(context, { offerId, text }),
    });
  }

  /* An answer is for the offer the organizer read, and only while it is the current one */
  private answer(
    { events }: CommandContext,
    data: { offerId: string; text?: string },
  ) {
    const current = events.findLast((e) => e.type === 'offer')?.offerId;
    if (data.offerId !== current)
      throw new ConflictException(
        'Grab has sent a newer offer. Reload the page to read it before you answer',
      );
    return data;
  }

  private async send(
    { em, user, proposal, events, stageSeq }: CommandContext,
    { terms, expectedStageSeq }: z.infer<typeof sendSchema>,
  ) {
    // Someone else sent an offer, or the organizer answered, after these terms were checked
    if (expectedStageSeq !== stageSeq)
      throw new ConflictException(
        'The proposal has changed since you checked this offer. Reload and check it again',
      );
    const config = await this.configs.current(em, user.companyId);
    const score =
      events.findLast((e) => e.type === 'analysis' && !e.data.superseded)?.data
        .score ?? null;
    const { problems, total } = checkOffer(config, terms, score);
    if (problems.length) throw new ConflictException(problems.join('. '));

    const offers = em.getRepository(Offer);
    const where = { companyId: user.companyId, proposalId: proposal.id };
    const version =
      (await offers.countBy({ ...where, kind: 'sent' as const })) + 1;
    const id = crypto.randomUUID();
    await offers.insert({
      ...where,
      id,
      authorId: user.userId,
      kind: 'sent',
      version,
      configVersionId: config.id,
      currency: config.policy.currency,
      terms: sentTerms(config, terms),
      total,
      sentAt: new Date(),
    });
    await offers.delete({ ...where, kind: 'draft' });
    return { offerId: id };
  }

  readDraft(user: SessionUser, proposalId: string, own: boolean) {
    return this.db.as(user, async (em) => {
      await this.cases.view(em, user, proposalId);
      const row = await em.getRepository(Offer).findOneBy({
        companyId: user.companyId,
        proposalId,
        kind: 'draft',
        draftKind: kindOf(own),
      });
      if (!row) return null;
      const { parts, duties, note } = row.terms;
      return { parts, duties, note };
    });
  }

  saveDraft(user: SessionUser, proposalId: string, own: boolean, draft: Draft) {
    return this.db.as(user, async (em) => {
      await this.openCase(em, user, proposalId);
      const offers = em.getRepository(Offer);
      const key = {
        companyId: user.companyId,
        proposalId,
        kind: 'draft' as const,
        draftKind: kindOf(own),
      };
      const terms = draft as Offer['terms'];
      const found = await offers.findOneBy(key);
      if (found)
        await offers.update({ id: found.id }, { terms, authorId: user.userId });
      else await offers.insert({ ...key, authorId: user.userId, terms });
    });
  }

  clearDrafts(user: SessionUser, proposalId: string) {
    return this.db.as(user, async (em) => {
      await this.cases.lock(em, user, proposalId);
      await em
        .getRepository(Offer)
        .delete({ companyId: user.companyId, proposalId, kind: 'draft' });
    });
  }

  /* Locks the case, so a save cannot slip in beside a send or a decision */
  private async openCase(
    em: EntityManager,
    user: SessionUser,
    proposalId: string,
  ) {
    await this.cases.lock(em, user, proposalId);
    const stage = stageOf(
      await this.cases.history(em, user.companyId, proposalId),
    );
    if (stage === 'accepted' || stage === 'declined')
      throw new ConflictException(MOVED_ON);
  }
}
