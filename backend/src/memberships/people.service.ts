import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Company } from '../companies/company.entity.js';
import { Db, isUniqueViolation } from '../database/db.js';
import { Mailer } from '../identity/mailer.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { digest, newToken } from '../identity/tokens.js';
import { CompanyInvitation } from './invitation.entity.js';
import { CompanyMembership } from './membership.entity.js';

const INVITATION_DAYS = 7;
const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? '';

/** Refuses a change that would leave the company without an active administrator. */
export async function keepOneAdmin(
  em: EntityManager,
  target: CompanyMembership,
) {
  if (target.role !== 'admin' || target.status !== 'active') return;
  const admins = await em.getRepository(CompanyMembership).countBy({
    companyId: target.companyId,
    role: 'admin',
    status: 'active',
  });
  if (admins <= 1)
    throw new ConflictException('A workspace keeps at least one administrator');
}

@Injectable()
export class PeopleService {
  constructor(
    private readonly db: Db,
    private readonly mailer: Mailer,
  ) {}

  /** Staff of this workspace and open invitations. The own account comes first. */
  list(admin: SessionUser) {
    return this.db.as(admin, async (em) => {
      const members = await em.query(
        `SELECT u.id, u.name, u.email, u.phone, u.last_active_at, m.status
         FROM company_memberships m JOIN users u ON u.id = m.user_id
         WHERE m.company_id = $1 ORDER BY u.id <> $2, u.name`,
        [admin.companyId, admin.userId],
      );
      const invited = await em
        .getRepository(CompanyInvitation)
        .createQueryBuilder('i')
        .where('i.companyId = :companyId', { companyId: admin.companyId })
        .andWhere(
          'i.redeemedAt IS NULL AND i.revokedAt IS NULL AND i.expiresAt > now()',
        )
        .orderBy('i.createdAt')
        .getMany();
      const company = await em
        .getRepository(Company)
        .findOneByOrFail({ id: admin.companyId });
      const person = { role: 'reviewer' as const, org: company.name };
      return [
        ...members.map((m: Record<string, any>) => ({
          ...person,
          id: m.id,
          name: m.name,
          email: m.email,
          phone: m.phone,
          status: m.status === 'active' ? 'Active' : 'No access',
          lastActive: day(m.last_active_at),
        })),
        ...invited.map((i) => ({
          ...person,
          id: i.id,
          name: i.name,
          email: i.email,
          phone: '',
          status: 'Invited',
          lastActive: '',
        })),
      ];
    });
  }

  async invite(
    admin: SessionUser,
    { name, email }: { name: string; email: string },
    origin: string,
  ) {
    const token = newToken();
    try {
      await this.db.as(admin, async (em) => {
        const [known] = await em.query(
          `SELECT 1 FROM company_memberships m JOIN users u ON u.id = m.user_id
           WHERE m.company_id = $1 AND u.email = $2`,
          [admin.companyId, email],
        );
        if (known)
          throw new ConflictException(
            'This person already works here. Use "Give access" if theirs was removed',
          );
        const invitations = em.getRepository(CompanyInvitation);
        // An expired invitation makes room for a new one
        await invitations
          .createQueryBuilder()
          .update()
          .set({ revokedAt: () => 'now()' })
          .where(
            'companyId = :companyId AND email = :email AND redeemedAt IS NULL AND revokedAt IS NULL AND expiresAt <= now()',
            { companyId: admin.companyId, email },
          )
          .execute();
        await invitations.insert({
          companyId: admin.companyId,
          email,
          name,
          invitedBy: admin.userId,
          role: 'reviewer',
          tokenDigest: digest(token),
          expiresAt: new Date(Date.now() + INVITATION_DAYS * 86_400_000),
        });
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'An invitation for this email is already waiting',
        );
      throw error;
    }
    await this.mailer.send({
      to: email,
      subject: 'You are invited to review proposals',
      text: `Accept within ${INVITATION_DAYS} days:\n${origin}/invitation?token=${token}`,
    });
  }

  setAccess(admin: SessionUser, accountId: string, allowed: boolean) {
    if (accountId === admin.userId)
      throw new ForbiddenException('You cannot change your own access');
    return this.db.as(admin, async (em) => {
      // Access changes of one company wait for each other, so two cannot remove both last admins
      await em.getRepository(Company).findOneOrFail({
        where: { id: admin.companyId },
        lock: { mode: 'pessimistic_write' },
      });
      const members = em.getRepository(CompanyMembership);
      const own = await members.findOneBy({
        companyId: admin.companyId,
        userId: admin.userId,
      });
      if (own?.status !== 'active' || own.role !== 'admin')
        throw new ForbiddenException('You are not allowed to do this');
      const target = await members.findOneBy({
        companyId: admin.companyId,
        userId: accountId,
      });
      if (!target) {
        const invited = await em
          .getRepository(CompanyInvitation)
          .existsBy({ companyId: admin.companyId, id: accountId });
        if (invited)
          throw new ConflictException('This invitation is not accepted yet');
        throw new NotFoundException();
      }
      if (!allowed) await keepOneAdmin(em, target);
      await members.update(
        { id: target.id },
        { status: allowed ? 'active' : 'disabled' },
      );
      if (!allowed)
        await em.query('SELECT app_private.session_revoke_staff($1)', [
          accountId,
        ]);
    });
  }
}
