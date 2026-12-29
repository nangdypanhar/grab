import { ConflictException, Injectable } from '@nestjs/common';
import { Db } from '../database/db.js';
import { User } from '../identity/user.entity.js';

export type NewUser = Pick<User, 'email' | 'name'>;

/** The API role cannot read password hashes or insert users: the app_private routines do. */
@Injectable()
export class UsersService {
  constructor(private readonly db: Db) {}

  findById(id: string): Promise<User | null> {
    return this.db.anonymous(async (em) => {
      // Row-level security shows a person their own profile only
      await em.query(`SELECT set_config('app.user_id', $1, true)`, [id]);
      return em.findOneBy(User, { id });
    });
  }

  async findCredentials(email: string) {
    const [found] = await this.db.anonymous((em) =>
      em.query<{ user_id: string; password_hash: string }[]>(
        'SELECT * FROM app_private.login_lookup($1)',
        [email],
      ),
    );
    return found
      ? { userId: found.user_id, passwordHash: found.password_hash }
      : null;
  }

  /** Saves the user and the password hash together, or neither. */
  async create({ email, name }: NewUser, passwordHash: string): Promise<User> {
    const [{ id }] = await this.db.anonymous((em) =>
      em.query<{ id: string | null }[]>(
        'SELECT app_private.register($1, $2, $3, $4) AS id',
        [email, name, '', passwordHash],
      ),
    );
    if (!id) {
      throw new ConflictException('An account already uses this email address');
    }
    return (await this.findById(id))!;
  }
}
