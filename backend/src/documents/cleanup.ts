import type { EntityManager } from 'typeorm';
import { StoredDocument } from './document.entity.js';
import type { StorageDisk } from './file-store.js';

/**
 * Retries failed deletions and removes uploads that never finished. It only touches records
 * that no request can turn into a usable file again, so a linked PDF is never at risk.
 */
export async function cleanUpDocuments(
  em: EntityManager,
  store: StorageDisk,
  olderThan = new Date(Date.now() - 3_600_000),
) {
  const documents = em.getRepository(StoredDocument);
  const rows = await documents
    .createQueryBuilder('d')
    .setLock('pessimistic_write')
    .setOnLocked('skip_locked')
    .where(
      "d.state = 'deleting' OR (d.state = 'uploading' AND d.createdAt < :olderThan)",
      { olderThan },
    )
    .getMany();
  for (const row of rows) {
    await store.delete(row.storageKey);
    await documents.delete({ id: row.id });
  }
  return rows.length;
}
