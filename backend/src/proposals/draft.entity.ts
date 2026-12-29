import {
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CreatedAt, UpdatedAt } from '../common/columns.js';
import { Company } from '../companies/company.entity.js';
import { StoredDocument } from '../documents/document.entity.js';
import { User } from '../identity/user.entity.js';

export type ContactDraft = Partial<{
  name: string;
  org: string;
  email: string;
  phone: string;
}>;

/** The one proposal of an organizer that is not sent yet. */
@Entity('proposal_drafts')
@Unique(['companyId', 'ownerId'])
@Index(['documentId'])
@ForeignKey(
  () => StoredDocument,
  ['companyId', 'documentId'],
  ['companyId', 'id'],
)
export class ProposalDraft {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  ownerId: string;

  /* Stable across edits: it becomes the idempotency key of the submission */
  @Column({ type: 'uuid' })
  submissionId: string;

  @Column({ type: 'jsonb', default: {} })
  contact: ContactDraft;

  @Column({ type: 'uuid', nullable: true })
  documentId: string | null;

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
