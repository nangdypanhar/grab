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
import { User } from './user.entity.js';

@Entity('sessions')
@Unique(['tokenDigest'])
@Index(['userId', 'companyId'])
@Check(`"kind" IN ('staff', 'organizer')`)
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User, { onDelete: 'CASCADE' })
  userId: string;

  /* Fixed at sign-in, so a removed staff member never carries on as an organizer */
  @Column({ type: 'text' })
  kind: 'staff' | 'organizer';

  @Column({ type: 'text' })
  tokenDigest: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @CreatedAt()
  createdAt: Date;
}
