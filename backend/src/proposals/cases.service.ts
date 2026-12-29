import { Injectable, NotFoundException } from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { Db, isStaff, type Actor } from '../database/db.js';
import { StoredDocument } from '../documents/document.entity.js';
import { ProposalEvent } from './event.entity.js';
import { Proposal } from './proposal.entity.js';
import { caseView, type OfferSnapshot } from './view.js';

type OfferLoader = (
  em: EntityManager,
  proposalIds: string[],
) => Promise<OfferSnapshot[]>;

@Injectable()
export class CasesService {
  private loadOffers: OfferLoader = async () => [];

  constructor(private readonly db: Db) {}

  /** The Offers module supplies the sent terms that the history refers to. */
  provideOffers(loader: OfferLoader) {
    this.loadOffers = loader;
  }

  /* An organizer sees their own cases. The database policies say the same */
  private scope(actor: Actor) {
    return {
      companyId: actor.companyId,
      ...(actor.role === 'organizer' ? { ownerId: actor.userId } : {}),
    };
  }

  list(actor: Actor) {
    return this.db.as(actor, async (em) =>
      this.views(
        em,
        actor,
        await em.getRepository(Proposal).find({
          where: this.scope(actor),
          order: { submittedAt: 'DESC' },
        }),
      ),
    );
  }

  get(actor: Actor, id: string) {
    return this.db.as(actor, (em) => this.view(em, actor, id));
  }

  async view(em: EntityManager, actor: Actor, id: string) {
    const proposal = await em
      .getRepository(Proposal)
      .findOneBy({ ...this.scope(actor), id });
    if (!proposal) throw new NotFoundException();
    const [view] = await this.views(em, actor, [proposal]);
    return view;
  }

  /** Locked until the transaction ends, so two writes cannot act on the same old state. */
  async lock(em: EntityManager, actor: Actor, id: string) {
    const proposal = await em.getRepository(Proposal).findOne({
      where: { ...this.scope(actor), id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!proposal) throw new NotFoundException();
    return proposal;
  }

  history(em: EntityManager, companyId: string, proposalId: string) {
    return em.getRepository(ProposalEvent).find({
      where: { companyId, proposalId },
      order: { seq: 'ASC' },
    });
  }

  private async views(em: EntityManager, actor: Actor, proposals: Proposal[]) {
    if (!proposals.length) return [];
    const ids = proposals.map((p) => p.id);
    const where = { companyId: actor.companyId, proposalId: In(ids) };
    const events = await em
      .getRepository(ProposalEvent)
      .find({ where, order: { seq: 'ASC' } });
    const documents = await em
      .getRepository(StoredDocument)
      .find({ where: { ...where, state: 'ready' } });
    const offers = new Map(
      (await this.loadOffers(em, ids)).map((offer) => [offer.id, offer]),
    );
    const of = <T extends { proposalId: string | null }>(rows: T[]) =>
      Map.groupBy(rows, (row) => row.proposalId!);
    const eventsOf = of(events);
    const documentsOf = of(documents);
    return proposals.map((proposal) =>
      caseView(
        {
          proposal,
          events: eventsOf.get(proposal.id) ?? [],
          documents: documentsOf.get(proposal.id) ?? [],
          offers,
        },
        isStaff(actor),
      ),
    );
  }
}
