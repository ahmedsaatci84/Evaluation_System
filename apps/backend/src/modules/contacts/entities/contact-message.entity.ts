import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

/** Django `ContactMessage` (`contact_messages`). */
@Entity('contact_messages')
export class ContactMessage extends BaseEntity {
  @Column({ length: 100 })
  name: string;

  @Column({ length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ length: 200 })
  subject: string;

  @Column({ type: 'text' })
  message: string;

  @Index('idx_contact_messages_is_read')
  @Column({ default: false })
  isRead: boolean;
}
