import {
  Check,
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Company } from '../companies/company.entity.js';
import { StoredDocument } from '../documents/document.entity.js';
import { EvaluationRun } from '../evaluation/run.entity.js';
import { User } from '../identity/user.entity.js';
import { Offer } from '../offers/offer.entity.js';
import { Proposal } from './proposal.entity.js';

export const EVENT_TYPES = [
  'sent',
  'asked',
  'replied',
  'message',
  'offer',
  'changes',
  'accepted',
  'declined',
  'task',
  'note',
  'approval',
  'analysis',
  'assign',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** The history of a case. Rows are only added. */
@Entity('proposal_events')
@Unique(['companyId', 'proposalId', 'seq'])
@Unique(['companyId', 'id'])
@Index(['companyId', 'proposalId', 'actorId', 'commandId'], {
  unique: true,
  where: '"command_id" IS NOT NULL',
})
@Index(['evaluationRunId'], {
  unique: true,
  where: '"evaluation_run_id" IS NOT NULL',
})
@ForeignKey(
  () => EvaluationRun,
  ['companyId', 'proposalId', 'evaluationRunId'],
  ['companyId', 'proposalId', 'id'],
)
@Check(
  `"type" IN ('sent', 'asked', 'replied', 'message', 'offer', 'changes', 'accepted', 'declined', 'task', 'note', 'approval', 'analysis', 'assign')`,
)
@Check(`"actor_role" IN ('organizer', 'reviewer')`)
@ForeignKey(() => Proposal, ['companyId', 'proposalId'], ['companyId', 'id'])
@ForeignKey(
  () => StoredDocument,
  ['companyId', 'proposalId', 'documentId'],
  ['companyId', 'proposalId', 'id'],
)
@ForeignKey(
  () => Offer,
  ['companyId', 'proposalId', 'offerId'],
  ['companyId', 'proposalId', 'id'],
)
export class ProposalEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  proposalId: string;

  /* Order of the history. Allocated while the proposal row is locked */
  @Column({ type: 'int', generated: 'increment' })
  seq: number;

  @Column({ type: 'text' })
  type: EventType;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  actorId: string;

  @Column({ type: 'text' })
  actorRole: 'organizer' | 'reviewer';

  @Column({ type: 'text' })
  actorName: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  at: Date;

  @Column({ type: 'text', nullable: true })
  commandId: string | null;

  @Column({ type: 'text', nullable: true })
  requestFingerprint: string | null;

  @Column({ type: 'uuid', nullable: true })
  documentId: string | null;

  /* The sent offer that an 'offer' entry publishes, or that a response answers */
  @Column({ type: 'uuid', nullable: true })
  offerId: string | null;

  /* The finished run that an 'analysis' entry reports */
  @Column({ type: 'uuid', nullable: true })
  evaluationRunId: string | null;

  @Column({ type: 'jsonb', default: {} })
  data: Record<string, any>;
}
