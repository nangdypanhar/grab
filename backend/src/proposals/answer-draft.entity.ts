import {
  Column,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CreatedAt, UpdatedAt } from '../common/columns.js';
import { Company } from '../companies/company.entity.js';
import { User } from '../identity/user.entity.js';

@Entity('answer_drafts')
@Index(['companyId', 'ownerId', 'proposalId'], { unique: true })
export class AnswerDraft {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  ownerId: string;

  @Column({ type: 'uuid' })
  proposalId: string;

  @Column({ type: 'varchar', length: 255 })
  askedId: string;

  @Column({ type: 'jsonb', default: [] })
  answers: string[];

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
