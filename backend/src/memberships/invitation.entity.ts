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

@Entity('company_invitations')
@Unique(['tokenDigest'])
@Index(['companyId', 'email'], {
  unique: true,
  where: `"redeemed_at" IS NULL AND "revoked_at" IS NULL`,
})
@Check(`"role" IN ('admin', 'reviewer')`)
export class CompanyInvitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'text' })
  email: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => User)
  invitedBy: string;

  @Column({ type: 'text' })
  role: 'admin' | 'reviewer';

  @Column({ type: 'text' })
  tokenDigest: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  redeemedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @CreatedAt()
  createdAt: Date;
}
