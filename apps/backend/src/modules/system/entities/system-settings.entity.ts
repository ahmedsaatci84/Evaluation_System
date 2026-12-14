import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { User } from '../../users/entities/user.entity.js';

export const SYSTEM_SETTINGS_ID = 1;

/** Singleton row (id is always 1), same semantics as the Django `SystemSettings` model. */
@Entity('system_settings')
@Check('chk_system_settings_singleton', 'id = 1')
export class SystemSettings extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', default: SYSTEM_SETTINGS_ID, transformer: bigintTransformer })
  id: number;

  @Column({ default: true })
  isSystemOpen: boolean;

  @Column({
    // VARCHAR, not TEXT: MySQL only allows a literal default on VARCHAR. Matches the DTO's MaxLength(2000).
    type: 'varchar',
    length: 2000,
    nullable: true,
    default: 'The system is currently closed for maintenance. Please check back later.',
  })
  closureMessage: string | null;

  @Column({ type: 'datetime', nullable: true })
  closureStartDate: Date | null;

  @Column({ type: 'datetime', nullable: true })
  closureEndDate: Date | null;

  @Column({ default: true })
  allowAdminAccess: boolean;

  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  updatedById: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'updated_by_id' })
  updatedBy: User | null;
}
