import {
  Check,
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CreatedAt } from '../common/columns.js';
import { Company } from '../companies/company.entity.js';
import { User } from '../identity/user.entity.js';
import { Proposal } from '../proposals/proposal.entity.js';

export const MAX_BYTES = 10_000_000;

/** What is known about a stored PDF. The bytes live in the file store under storageKey. */
@Entity('documents')
@Unique(['storageKey'])
@Unique(['companyId', 'id'])
@Index(['companyId', 'uploaderId', 'state'])
@Unique(['companyId', 'proposalId', 'version'])
@Unique(['companyId', 'proposalId', 'id'])
@Check(`("proposal_id" IS NULL) = ("version" IS NULL)`)
@Check(`"version" > 0`)
@ForeignKey(() => Proposal, ['companyId', 'proposalId'], ['companyId', 'id'])
@Check(`"byte_size" BETWEEN 1 AND ${MAX_BYTES}`)
@Check(`"state" IN ('uploading', 'ready', 'deleting')`)
export class StoredDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  uploaderId: string;

  @Column({ type: 'text' })
  storageKey: string;

  @Column({ type: 'text' })
  originalName: string;

  @Column({ type: 'int' })
  byteSize: number;

  @Column({ type: 'text' })
  mediaType: string;

  /* Only a ready document can be read or attached */
  @Column({ type: 'text' })
  state: 'uploading' | 'ready' | 'deleting';

  /* Stays null while real extraction is disabled */
  @Column({ type: 'jsonb', nullable: true })
  extractedContent: unknown;

  /* Both stay null until the upload is submitted. From then on the file is history */
  @Column({ type: 'uuid', nullable: true })
  proposalId: string | null;

  @Column({ type: 'int', nullable: true })
  version: number | null;

  @CreatedAt()
  createdAt: Date;
}
