import { ConflictException, Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Company } from '../companies/company.entity.js';
import { Db } from '../database/db.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { CompanyConfigVersion } from './config-version.entity.js';
import type { CompanyConfig } from './config.schema.js';

export const configView = (row: CompanyConfigVersion) => ({
  version: row.version,
  createdAt: row.createdAt.toISOString(),
  createdBy: row.createdBy,
  criteria: row.criteria,
  products: row.products,
  duties: row.duties,
  policy: row.policy,
});

@Injectable()
export class ConfigService {
  constructor(private readonly db: Db) {}

  /** The policy that applies now. For an outgoing offer, call it inside the sending transaction. */
  current(em: EntityManager, companyId: string) {
    return em.getRepository(CompanyConfigVersion).findOneOrFail({
      where: { companyId },
      order: { version: 'DESC' },
    });
  }

  /** The exact version an earlier result was made with. */
  byId(em: EntityManager, companyId: string, id: string) {
    return em
      .getRepository(CompanyConfigVersion)
      .findOneByOrFail({ companyId, id });
  }

  history(user: SessionUser) {
    return this.db.as(user, async (em) =>
      (
        await em.getRepository(CompanyConfigVersion).find({
          where: { companyId: user.companyId },
          order: { version: 'DESC' },
        })
      ).map(configView),
    );
  }

  read(user: SessionUser) {
    return this.db.as(user, async (em) =>
      configView(await this.current(em, user.companyId)),
    );
  }

  publish(user: SessionUser, baseVersion: number, config: CompanyConfig) {
    return this.db.as(user, async (em) => {
      // Publications of one company wait for each other
      await em.getRepository(Company).findOneOrFail({
        where: { id: user.companyId },
        lock: { mode: 'pessimistic_write' },
      });
      const latest = await this.current(em, user.companyId);
      if (latest.version !== baseVersion)
        throw new ConflictException(
          `The configuration has changed. Reload version ${latest.version} and apply your change again`,
        );
      const repository = em.getRepository(CompanyConfigVersion);
      const row = await repository.save(
        repository.create({
          ...config,
          companyId: user.companyId,
          version: baseVersion + 1,
          createdBy: user.userId,
        }),
      );
      return configView(row);
    });
  }
}
