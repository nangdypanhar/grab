import { Column, Entity, ForeignKey, PrimaryColumn } from 'typeorm';
import { User } from './user.entity.js';

/** Password material of the local auth provider. The API role cannot read this table. */
@Entity('local_credentials')
export class LocalCredential {
  @PrimaryColumn({ type: 'uuid' })
  @ForeignKey(() => User, { onDelete: 'CASCADE' })
  userId: string;

  @Column({ type: 'text' })
  passwordHash: string;
}
