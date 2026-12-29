import { Check, Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { CreatedAt, UpdatedAt } from '../common/columns.js';

/** A global profile. What someone may do in a workspace comes from a membership, never from here. */
@Entity('users')
@Unique(['authSubject'])
@Unique(['email'])
@Check(`"email" = lower("email")`)
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  authSubject: string;

  @Column({ type: 'text' })
  email: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', default: '' })
  org: string;

  @Column({ type: 'text', default: '' })
  phone: string;

  @Column({ type: 'timestamptz', nullable: true })
  lastActiveAt: Date | null;

  @CreatedAt()
  createdAt: Date;

  @UpdatedAt()
  updatedAt: Date;
}
