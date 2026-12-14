import { Column, Entity, Index, JoinColumn, ManyToOne, Unique, type Relation } from 'typeorm';
import { BaseEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { User } from '../../users/entities/user.entity.js';

/** Hashed, rotating refresh tokens (replaces Django DB sessions). */
@Entity('refresh_tokens')
@Unique('uq_refresh_tokens_token_hash', ['tokenHash'])
export class RefreshToken extends BaseEntity {
  @Index('idx_refresh_tokens_user_id')
  @Column({ type: 'bigint', transformer: bigintTransformer })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ length: 128 })
  tokenHash: string;

  @Column({ type: 'datetime' })
  expiresAt: Date;

  @Column({ type: 'datetime', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;
}
