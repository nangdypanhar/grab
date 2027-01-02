import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { EngineResult } from './ai-engine.client.js';

export type EvaluationStatus = 'processing' | 'completed' | 'failed';

@Entity('proposal_evaluations')
export class ProposalEvaluation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  @Index()
  proposalId: string | null;

  @Column('text', { name: 'fileName' })
  fileName: string;

  @Column('text', { default: 'processing' })
  status: EvaluationStatus;

  /** What the AI read from the document: organizer, budget, missing fields... */
  @Column('jsonb', { nullable: true })
  information: EngineResult['information'] | null;

  /** Score, recommendation and the evidence for each check. */
  @Column('jsonb', { nullable: true })
  evaluation: EngineResult['evaluation'] | null;

  /** Why it failed, safe to show to the user. */
  @Column('text', { nullable: true })
  error: string | null;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamptz' })
  createdAt: Date;

  @Column('timestamptz', { name: 'finishedAt', nullable: true })
  finishedAt: Date | null;
}
