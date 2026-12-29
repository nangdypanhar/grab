import {
  Check,
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CreatedAt, UpdatedAt } from '../common/columns.js';
import { Company } from '../companies/company.entity.js';
import { CompanyConfigVersion } from '../company-config/config-version.entity.js';
import { User } from '../identity/user.entity.js';
import { Proposal } from '../proposals/proposal.entity.js';

export interface OfferTerms {
  parts: Record<string, { value: number; terms: string }>;
  duties: string[];
  note: string;
  /** The names and duty texts as they were sent, so the letter can be reproduced. */
  labels?: { products: Record<string, string>; duties: Record<string, string> };
}

/**
 * Editable drafts, one of each kind, and sent versions, which never change. A new offer is
 * always a new row.
 */
@Entity('offers')
@Unique(['companyId', 'proposalId', 'id'])
@Index(['companyId', 'proposalId', 'draftKind'], {
  unique: true,
  where: `"kind" = 'draft'`,
})
@Index(['companyId', 'proposalId', 'version'], {
  unique: true,
  where: `"kind" = 'sent'`,
})
@Check(`"kind" IN ('draft', 'sent')`)
@Check(`"draft_kind" IN ('own', 'suggested')`)
@Check(`("kind" = 'draft') = ("draft_kind" IS NOT NULL)`)
@Check(
  `"kind" <> 'sent' OR ("version" IS NOT NULL AND "version" > 0 AND "total" IS NOT NULL AND "total" > 0 AND "sent_at" IS NOT NULL AND "config_version_id" IS NOT NULL)`,
)
@ForeignKey(() => Proposal, ['companyId', 'proposalId'], ['companyId', 'id'])
@ForeignKey(
  () => CompanyConfigVersion,
  ['companyId', 'configVersionId'],
  ['companyId', 'id'],
)
export class Offer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  proposalId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  authorId: string;

  @Column({ type: 'text' })
  kind: 'draft' | 'sent';

  @Column({ type: 'text', nullable: true })
  draftKind: 'own' | 'suggested' | null;

  @Column({ type: 'int', nullable: true })
  version: number | null;

  @Column({ type: 'uuid', nullable: true })
  configVersionId: string | null;

  @Column({ type: 'text', default: 'USD' })
  currency: string;

  @Column({ type: 'jsonb' })
  terms: OfferTerms;

  @Column({ type: 'int', nullable: true })
  total: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
