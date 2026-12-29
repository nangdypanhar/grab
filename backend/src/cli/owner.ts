import type { EntityManager } from 'typeorm';
import source from '../database/data-source.js';

/** One transaction on the migration connection. rollback: show what would happen and keep nothing. */
export async function asOwner<T>(
  work: (em: EntityManager) => Promise<T>,
  { rollback = false } = {},
) {
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    const { host, pathname } = new URL(
      process.env.DATABASE_URL ?? `postgres://${process.env.DB_HOST}/`,
    );
    console.log(`Database: ${host}${pathname}`);
    await runner.startTransaction();
    const result = await work(runner.manager);
    if (rollback) await runner.rollbackTransaction();
    else await runner.commitTransaction();
    return result;
  } catch (error) {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    throw error;
  } finally {
    await runner.release();
    await source.destroy();
  }
}
