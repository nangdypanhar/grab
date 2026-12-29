import { Column, Entity, ForeignKey, Index, PrimaryColumn } from 'typeorm';
import { Company } from '../companies/company.entity.js';
import { User } from '../identity/user.entity.js';
import { ProposalEvent } from '../proposals/event.entity.js';

@Entity('notification_reads')
@Index(['companyId', 'eventId'])
@ForeignKey(() => ProposalEvent, ['companyId', 'eventId'], ['companyId', 'id'])
export class NotificationRead {
  @PrimaryColumn({ type: 'uuid' })
  @ForeignKey(() => Company)
  companyId: string;

  @PrimaryColumn({ type: 'uuid' })
  @ForeignKey(() => User)
  userId: string;

  @PrimaryColumn({ type: 'uuid' })
  eventId: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  readAt: Date;
}
