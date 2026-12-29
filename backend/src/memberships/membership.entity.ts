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
import { User } from '../identity/user.entity.js';

@Entity('company_memberships')
@Unique(['companyId', 'userId'])
@Index(['companyId', 'status'])
@Index(['userId'])
@Check(`"role" IN ('admin', 'reviewer')`)
@Check(`"status" IN ('active', 'disabled')`)
export class CompanyMembership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  userId: string;

  @Column({ type: 'text' })
  role: 'admin' | 'reviewer';

  @Column({ type: 'text', default: 'active' })
  status: 'active' | 'disabled';

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
