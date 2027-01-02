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
import { StoredDocument } from '../documents/document.entity.js';
import { User } from '../identity/user.entity.js';
import { Proposal } from '../proposals/proposal.entity.js';
import type { EvaluationResult } from './contracts.js';

export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed';

/** One evaluation of one exact input. The table is also the work queue. */
@Entity('evaluation_runs')
@Unique(['companyId', 'proposalId', 'id'])
@Index(['companyId', 'proposalId', 'createdAt'])
@Index(['companyId', 'status', 'availableAt'])
@Index(
  ['companyId', 'proposalId', 'documentId', 'configVersionId', 'evidenceSeq'],
  { unique: true, where: `"status" IN ('queued', 'running')` },
)
@Check(`"status" IN ('queued', 'running', 'succeeded', 'failed')`)
@Check(`"score" BETWEEN 0 AND 100`)
@ForeignKey(() => Proposal, ['companyId', 'proposalId'], ['companyId', 'id'])
@ForeignKey(
  () => StoredDocument,
  ['companyId', 'proposalId', 'documentId'],
  ['companyId', 'proposalId', 'id'],
)
@ForeignKey(
  () => CompanyConfigVersion,
  ['companyId', 'configVersionId'],
  ['companyId', 'id'],
)
export class EvaluationRun {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  proposalId: string;

  @Column({ type: 'uuid' })
  documentId: string;

  @Column({ type: 'uuid' })
  configVersionId: string;

  /* seq of the newest entry that changed the evidence when the run was asked for. 0: none */
  @Column({ type: 'int' })
  evidenceSeq: number;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  requestedBy: string;

  /* Kept here because the worker may not read the user table */
  @Column({ type: 'text' })
  requestedByName: string;

  @Column({ type: 'text', default: 'queued' })
  status: RunStatus;

  /* null: the run could not score. Not the same as 0 */
  @Column({ type: 'int', nullable: true })
  score: number | null;

  @Column({ type: 'jsonb', nullable: true })
  result: EvaluationResult | null;

  @Column({ type: 'text', nullable: true })
  errorCode: string | null;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  availableAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  leaseUntil: Date | null;

  @Column({ type: 'uuid', nullable: true })
  claimId: string | null;

  /* The input moved on while the run was working */
  @Column({ type: 'boolean', default: false })
  stale: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
