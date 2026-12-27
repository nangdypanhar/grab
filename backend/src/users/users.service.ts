import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { LocalCredential } from './local-credential.entity.js';
import { User } from './user.entity.js';

const UNIQUE_VIOLATION = '23505';

export type NewUser = Pick<User, 'email' | 'name'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(LocalCredential)
    private readonly credentials: Repository<LocalCredential>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  findCredentials(email: string): Promise<LocalCredential | null> {
    return this.credentials.findOneBy({ user: { email } });
  }

  /** Saves the user and the password hash together, or neither. */
  async create(details: NewUser, passwordHash: string): Promise<User> {
    const id = randomUUID();
    try {
      return await this.users.manager.transaction(async (manager) => {
        const user = await manager.save(
          manager.create(User, { ...details, id, authSubject: id }),
        );
        await manager.insert(LocalCredential, { userId: id, passwordHash });
        return user;
      });
    } catch (error) {
      // The unique index decides, so two sign-ups at the same moment cannot both pass.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ) {
        throw new ConflictException(
          'An account already uses this email address',
        );
      }
      throw error;
    }
  }
}
