import { Injectable } from '@nestjs/common';
import { Db } from '../database/db.js';
import { hashPassword, verifyPassword } from './passwords.js';

export interface Registration {
  email: string;
  name: string;
  org: string;
  password: string;
}

/**
 * Who someone is. Sessions and permissions stay with this application, so another identity
 * provider only has to answer these calls.
 */
export abstract class AuthProvider {
  /** The verified user, or null. */
  abstract verify(email: string, password: string): Promise<string | null>;
  /** A new organizer account, or null when the email is taken. */
  abstract register(details: Registration): Promise<string | null>;
  abstract credential(password: string): Promise<string>;
}

/** Passwords kept by this application. It does not confirm email addresses at registration. */
@Injectable()
export class LocalAuthProvider extends AuthProvider {
  constructor(private readonly db: Db) {
    super();
  }

  async verify(email: string, password: string) {
    const [found] = await this.db.anonymous((em) =>
      em.query('SELECT * FROM app_private.login_lookup($1)', [email]),
    );
    const ok = await verifyPassword(password, found?.password_hash ?? null);
    return ok ? (found.user_id as string) : null;
  }

  async register({ email, name, org, password }: Registration) {
    const hash = await hashPassword(password);
    const [{ id }] = await this.db.anonymous((em) =>
      em.query('SELECT app_private.register($1, $2, $3, $4) AS id', [
        email,
        name,
        org,
        hash,
      ]),
    );
    return id as string | null;
  }

  credential(password: string) {
    return hashPassword(password);
  }
}
