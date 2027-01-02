import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { StorageFileNotFoundError } from '@nestjs/storage';
import type { EntityManager } from 'typeorm';
import { Db, isStaff, type Actor } from '../database/db.js';
import { StoredDocument } from './document.entity.js';
import { StorageDisk } from './file-store.js';
import { inspectPdf, MAX_PAGES, type PdfVerdict } from './pdf-check.js';

export const documentView = (row: StoredDocument) => ({
  id: row.id,
  name: row.originalName,
  size: row.byteSize,
});

/** A display name: no path, no control characters, a .pdf ending. */
export function safeName(original: string) {
  const base = original
    .split(/[\\/]/)
    .at(-1)!
    .replace(/[\p{Cc}\p{Cf}<>:"|?*]/gu, '')
    .replace(/^\.+/, '')
    .trim();
  const stem = base
    .replace(/\.pdf$/i, '')
    .slice(0, 140)
    .trim();
  return `${stem || 'Proposal'}.pdf`;
}

const REJECTED: Record<Exclude<PdfVerdict, 'ok' | 'busy'>, string> = {
  broken: 'This file could not be read as a PDF.',
  password: 'This PDF is protected by a password. Save it without one.',
  pages: `Choose a PDF with at most ${MAX_PAGES} pages.`,
};

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger('Documents');

  constructor(
    private readonly db: Db,
    private readonly store: StorageDisk,
  ) {}

  async upload(actor: Actor, file: { originalname: string; buffer: Buffer }) {
    if (!/\.pdf$/i.test(file.originalname))
      throw new UnsupportedMediaTypeException('Choose a PDF file.');
    if (!file.buffer.length) throw new BadRequestException(REJECTED.broken);
    const verdict = await inspectPdf(file.buffer, actor.userId);
    if (verdict === 'busy')
      throw new HttpException(
        'Files are still being checked. Try again in a moment',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    if (verdict !== 'ok')
      throw new UnsupportedMediaTypeException(REJECTED[verdict]);

    // The record exists first, so bytes without a record cannot happen
    const row = await this.db.as(actor, (em) =>
      em.getRepository(StoredDocument).save({
        companyId: actor.companyId,
        uploaderId: actor.userId,
        storageKey: `${actor.companyId}/${randomUUID()}.pdf`,
        originalName: safeName(file.originalname),
        byteSize: file.buffer.length,
        mediaType: 'application/pdf',
        state: 'uploading' as const,
      }),
    );
    try {
      await this.store.put(row.storageKey, file.buffer, {
        contentType: 'application/pdf',
      });
      await this.db.as(actor, (em) =>
        em
          .getRepository(StoredDocument)
          .update({ id: row.id }, { state: 'ready' }),
      );
    } catch (error) {
      this.logger.error(`Upload ${row.id} failed: ${(error as Error).name}`);
      await this.discard(actor, row);
      throw new ServiceUnavailableException(
        'The file could not be stored. Try again',
      );
    }
    return documentView(row);
  }

  /**
   * Organizers read what they uploaded. Staff read what is part of a submitted case.
   * Everything else is "not found", so an ID tells nothing.
   */
  async open(actor: Actor, id: string) {
    const row = await this.db.as(actor, (em) =>
      em.getRepository(StoredDocument).findOneBy({
        id,
        companyId: actor.companyId,
        state: 'ready',
      }),
    );
    if (!row || !(await this.mayRead(actor, row)))
      throw new NotFoundException();
    try {
      return { row, body: (await this.store.get(row.storageKey)).body };
    } catch (error) {
      if (!(error instanceof StorageFileNotFoundError)) throw error;
      this.logger.error(`Document ${row.id} has no stored bytes`);
      throw new NotFoundException();
    }
  }

  private async mayRead(actor: Actor, row: StoredDocument) {
    if (row.uploaderId === actor.userId) return true;
    return (isStaff(actor) || actor.role === 'worker') && !!row.proposalId;
  }

  /** The owner removes an upload that nothing refers to. */
  async remove(actor: Actor, id: string) {
    const row = await this.db.as(actor, async (em) => {
      const found = await this.lockEligible(em, actor, id);
      await this.assertUnused(em, found);
      await em
        .getRepository(StoredDocument)
        .update({ id }, { state: 'deleting' });
      return found;
    });
    await this.discard(actor, row);
  }

  /**
   * For work inside a transaction that attaches or removes an upload: the caller's own ready,
   * unlinked document, locked until the transaction ends.
   */
  async lockEligible(em: EntityManager, actor: Actor, id: string) {
    const row = await em.getRepository(StoredDocument).findOne({
      where: { id, companyId: actor.companyId, uploaderId: actor.userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!row || row.state !== 'ready') throw new NotFoundException();
    if (row.proposalId)
      throw new ConflictException('This file is part of a submitted proposal');
    return row;
  }

  /* A draft that holds the file has to let go of it first */
  private async assertUnused(em: EntityManager, row: StoredDocument) {
    const [used] = await em.query(
      'SELECT 1 FROM proposal_drafts WHERE document_id = $1',
      [row.id],
    );
    if (used) throw new ConflictException('This file is attached to a draft');
  }

  /* The bytes go first, then the record. A failure leaves a record that the cleanup retries */
  private async discard(actor: Actor, row: StoredDocument) {
    try {
      await this.store.delete(row.storageKey);
      await this.db.as(actor, (em) =>
        em.getRepository(StoredDocument).delete({ id: row.id }),
      );
    } catch (error) {
      this.logger.error(
        `Cleanup of ${row.id} is left for later: ${(error as Error).name}`,
      );
    }
  }
}
