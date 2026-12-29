import {
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Company } from '../companies/company.entity.js';
import { User } from '../identity/user.entity.js';

/** What was submitted. Stage, assignment and offers follow from the events, never from here. */
@Entity('proposals')
@Unique(['companyId', 'ownerId', 'submissionId'])
@Unique(['companyId', 'ref'])
@Unique(['companyId', 'id'])
@Index(['companyId', 'submittedAt'])
@Index(['companyId', 'ownerId', 'submittedAt'])
export class Proposal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  ownerId: string;

  @Column({ type: 'uuid' })
  submissionId: string;

  @Column({ type: 'text' })
  requestFingerprint: string;

  @Column({ type: 'text' })
  ref: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  org: string;

  @Column({ type: 'jsonb' })
  contact: { name: string; email: string; phone: string };

  @Column({ type: 'date', nullable: true })
  eventDate: string | null;

  @Column({ type: 'timestamptz' })
  submittedAt: Date;
}
