import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';

export type Role = 'organizer' | 'reviewer' | 'admin' | 'worker';

/** Who a transaction acts for. Built from a verified session or a claimed job, never from a request body. */
export interface Actor {
  companyId: string;
  userId: string;
  role: Role;
}

export const isStaff = (actor: Actor) =>
  actor.role === 'reviewer' || actor.role === 'admin';

/**
 * Every query runs as a restricted database role with the caller in transaction-local settings,
 * so the row-level security policies apply even when a query forgets its own filter.
 * Both settings end with the transaction: a pooled connection keeps nothing.
 */
@Injectable()
export class Db {
  constructor(@InjectDataSource() private readonly source: DataSource) {}

  as<T>(actor: Actor, work: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.source.transaction(async (em) => {
      // One statement, because the database can be far away. Setting role is SET LOCAL ROLE
      await em.query(
        `SELECT set_config('role', $1, true),
                set_config('app.company_id', $2, true),
                set_config('app.user_id', $3, true),
                set_config('app.role', $4, true)`,
        [
          actor.role === 'worker' ? 'grab_worker' : 'grab_api',
          actor.companyId,
          actor.userId,
          actor.role,
        ],
      );
      return work(em);
    });
  }

  /** Before sign-in: no tenant context, so only the app_private functions can reach data. */
  anonymous<T>(work: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.source.transaction(async (em) => {
      await em.query('SET LOCAL ROLE grab_api');
      return work(em);
    });
  }
}

export const isUniqueViolation = (error: unknown) =>
  (error as { code?: string } | null)?.code === '23505';
