import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { readCookie, SESSION_COOKIE } from '../common/http.js';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import type { EntityManager } from 'typeorm';
import { Db, type Actor } from '../database/db.js';
import type { Portal } from './portal.service.js';
import { digest } from './tokens.js';

export interface SessionUser extends Actor {
  name: string;
  org: string;
  email: string;
  phone: string;
}

const PERMISSIONS = {
  organizer: ['proposals:submit', 'offers:answer'],
  reviewer: ['proposals:review', 'offers:write'],
  admin: [
    'proposals:review',
    'offers:write',
    'people:manage',
    'config:manage',
    'company:manage',
  ],
};

/** The shape the frontend reads. An admin is presented as a reviewer with more permissions. */
export const sessionView = (user: SessionUser) => ({
  accountId: user.userId,
  role: user.role === 'organizer' ? 'organizer' : 'reviewer',
  name: user.name,
  org: user.org,
  email: user.email,
  phone: user.phone,
  companyId: user.companyId,
  permissions: PERMISSIONS[user.role as keyof typeof PERMISSIONS],
});

type Kind = 'staff' | 'organizer';

@Injectable()
export class SessionsService {
  constructor(
    private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly jwt: JwtService,
  ) {}

  /**
   * The signed-in person of this portal. The cookie is a JWT, but its signature is not enough:
   * the stored session and the current membership are checked too, so sign-out and removal act at once.
   */
  async resolve(request: Request, portal: Portal): Promise<SessionUser | null> {
    const token = readCookie(request, SESSION_COOKIE);
    if (!token || !(await this.isSigned(token))) return null;
    const [row] = await this.db.anonymous((em) =>
      em.query('SELECT * FROM app_private.session_resolve($1)', [
        digest(token),
      ]),
    );
    if (!row || row.company_id !== portal.id) return null;
    const staff = row.kind === 'staff';
    if (staff && row.membership_status !== 'active') return null;
    return {
      companyId: row.company_id,
      userId: row.user_id,
      role: staff ? row.membership_role : 'organizer',
      name: row.name,
      org: staff ? row.company_name : row.org,
      email: row.email,
      phone: row.phone,
    };
  }

  /**
   * A sign-in always starts a new session and ends the one the browser held.
   * All in one transaction, so a database far away does not make people wait.
   */
  async start(
    request: Request,
    response: Response,
    portal: Portal,
    userId: string,
    kindOf: Kind | ((em: EntityManager) => Promise<Kind>),
  ) {
    const maxAge = this.config.sessionHours * 3_600_000;
    // The id keeps two sign-ins of the same second apart
    const token = await this.jwt.signAsync(
      { sub: userId },
      { expiresIn: maxAge / 1000, jwtid: randomUUID() },
    );
    const held = readCookie(request, SESSION_COOKIE);
    const { kind, row } = await this.db.anonymous(async (em) => {
      const kind = typeof kindOf === 'string' ? kindOf : await kindOf(em);
      if (held)
        await em.query('SELECT app_private.session_revoke($1)', [digest(held)]);
      await em.query('SELECT app_private.session_create($1, $2, $3, $4, $5)', [
        portal.id,
        userId,
        kind,
        digest(token),
        new Date(Date.now() + maxAge),
      ]);
      const [row] = await em.query(
        'SELECT * FROM app_private.session_resolve($1)',
        [digest(token)],
      );
      return { kind, row };
    });
    response.cookie(SESSION_COOKIE, token, { ...this.cookie(), maxAge });
    return sessionView({
      companyId: portal.id,
      userId,
      role: kind === 'staff' ? row.membership_role : 'organizer',
      name: row.name,
      org: kind === 'staff' ? row.company_name : row.org,
      email: row.email,
      phone: row.phone,
    });
  }

  async end(request: Request, response: Response) {
    await this.revoke(request);
    response.clearCookie(SESSION_COOKIE, this.cookie());
  }

  private async revoke(request: Request) {
    const token = readCookie(request, SESSION_COOKIE);
    if (token)
      await this.db.anonymous((em) =>
        em.query('SELECT app_private.session_revoke($1)', [digest(token)]),
      );
  }

  private isSigned(token: string) {
    return this.jwt.verifyAsync(token).then(
      () => true,
      () => false,
    );
  }

  private cookie() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.secureCookie,
      path: '/',
    };
  }
}
