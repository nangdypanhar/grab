import { Injectable } from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { z } from 'zod';
import { Db, isStaff } from '../database/db.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { ProposalEvent, type EventType } from '../proposals/event.entity.js';
import { Proposal } from '../proposals/proposal.entity.js';
import { NotificationRead } from './read.entity.js';

/* The entries that the bell shows, written by the other side. The same list as the frontend */
const NEWS: Record<'reviewer' | 'organizer', EventType[]> = {
  reviewer: ['sent', 'replied', 'changes', 'accepted', 'declined', 'message'],
  organizer: ['offer', 'asked', 'declined', 'message'],
};
/* Every entry counts from the start: there is no older history to hide */
const BEFORE = '1970-01-01';

@Injectable()
export class NotificationsService {
  constructor(private readonly db: Db) {}

  read(user: SessionUser) {
    return this.db.as(user, (em) => this.state(em, user));
  }

  mark(user: SessionUser, ids: string[]) {
    const wanted = [
      ...new Set(ids.filter((id) => z.uuid().safeParse(id).success)),
    ];
    return this.db.as(user, async (em) => {
      const visible = wanted.length ? await this.visible(em, user, wanted) : [];
      if (visible.length)
        await em
          .getRepository(NotificationRead)
          .createQueryBuilder()
          .insert()
          .values(
            visible.map((eventId) => ({
              companyId: user.companyId,
              userId: user.userId,
              eventId,
            })),
          )
          .orIgnore()
          .execute();
      return this.state(em, user);
    });
  }

  /* Ids of news this person can actually see. Anything else is dropped without a word */
  private async visible(em: EntityManager, user: SessionUser, ids: string[]) {
    const side = isStaff(user) ? 'reviewer' : 'organizer';
    const events = await em.getRepository(ProposalEvent).findBy({
      companyId: user.companyId,
      id: In(ids),
      type: In(NEWS[side]),
      actorRole: side === 'reviewer' ? 'organizer' : 'reviewer',
    });
    if (side === 'reviewer') return events.map((e) => e.id);
    const own = await em.getRepository(Proposal).findBy({
      companyId: user.companyId,
      ownerId: user.userId,
    });
    return events
      .filter((e) => own.some((p) => p.id === e.proposalId))
      .map((e) => e.id);
  }

  private async state(em: EntityManager, user: SessionUser) {
    const rows = await em.getRepository(NotificationRead).findBy({
      companyId: user.companyId,
      userId: user.userId,
    });
    return { ids: rows.map((row) => row.eventId), before: BEFORE };
  }
}
