import { Exclude, Expose } from 'class-transformer';
import { Column, Entity, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserRole } from '../../../common/enums/role.enum.js';
import { permissionsForRole, type RolePermissions } from '../../../common/utils/permissions.utils.js';

/**
 * Django `auth_user` merged with `user_profiles` (the profile was always 1:1 and auto-created,
 * so the merge is lossless). `is_staff` / `is_superuser` are replaced by `role = admin`.
 */
@Entity('users')
@Unique('uq_users_username', ['username'])
@Unique('uq_users_email', ['email'])
export class User extends BaseEntity {
  @Column({ length: 150 })
  username: string;

  @Column({ length: 254 })
  email: string;

  @Exclude()
  @Column({ length: 255 })
  passwordHash: string;

  @Column({ length: 150, default: '' })
  firstName: string;

  @Column({ length: 150, default: '' })
  lastName: string;

  @Column({ type: 'enum', enum: UserRole, enumName: 'user_role', default: UserRole.Guest })
  role: UserRole;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ length: 5, default: 'en' })
  language: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'datetime', nullable: true })
  lastLogin: Date | null;

  @Expose()
  get fullName(): string {
    return `${this.firstName ?? ''} ${this.lastName ?? ''}`.trim();
  }

  @Expose()
  get permissions(): RolePermissions {
    return permissionsForRole(this.role);
  }
}
