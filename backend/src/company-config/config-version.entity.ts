import {
  Check,
  Column,
  Entity,
  ForeignKey,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CreatedAt } from '../common/columns.js';
import { Company } from '../companies/company.entity.js';
import { User } from '../identity/user.entity.js';
import type { CompanyConfig } from './config.schema.js';

/** Published rows never change. The highest version is the current one. */
@Entity('company_config_versions')
@Unique(['companyId', 'version'])
@Unique(['companyId', 'id'])
@Check(`"version" > 0`)
export class CompanyConfigVersion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @Column({ type: 'int' })
  version: number;

  @Column({ type: 'jsonb' })
  criteria: CompanyConfig['criteria'];

  @Column({ type: 'jsonb' })
  products: CompanyConfig['products'];

  @Column({ type: 'jsonb' })
  duties: CompanyConfig['duties'];

  @Column({ type: 'jsonb' })
  policy: CompanyConfig['policy'];

  /* null: published by the operator command */
  @Column({ type: 'uuid', nullable: true })
  @ForeignKey(() => User)
  createdBy: string | null;

  @CreatedAt()
  createdAt: Date;
}
