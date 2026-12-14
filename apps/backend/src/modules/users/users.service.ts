import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import type { Paginated } from '../../common/dto/pagination-query.dto.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto/user.dto.js';
import { User } from './entities/user.entity.js';

export const PASSWORD_HASH_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly i18n: I18nService,
  ) {}

  findById(id: number): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByUsername(username: string): Promise<User | null> {
    return this.users.findOne({ where: { username } });
  }

  async getOrFail(id: number): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw notFound(this.i18n, 'user');
    return user;
  }

  async list(query: UserQueryDto): Promise<Paginated<User>> {
    const qb = this.users.createQueryBuilder('u');
    applySearch(qb, query.search, ['u.username', 'u.email', 'u.first_name', 'u.last_name', 'u.phone']);
    if (query.role) qb.andWhere('u.role = :role', { role: query.role });
    if (query.isActive !== undefined) qb.andWhere('u.is_active = :isActive', { isActive: query.isActive });
    return paginate(
      qb,
      query,
      {
        username: 'u.username',
        email: 'u.email',
        role: 'u.role',
        createdAt: 'u.created_at',
        lastLogin: 'u.last_login',
      },
      { key: 'createdAt', order: 'DESC' },
    );
  }

  /** Creates a user. Self-registration always passes `role = guest`; admins may pass any role. */
  async create(dto: CreateUserDto, role: UserRole = UserRole.Guest): Promise<User> {
    await this.assertUnique(dto.username, dto.email);
    const user = this.users.create({
      username: dto.username,
      email: dto.email.toLowerCase(),
      passwordHash: await hash(dto.password, PASSWORD_HASH_ROUNDS),
      firstName: dto.firstName ?? '',
      lastName: dto.lastName ?? '',
      phone: dto.phone || null,
      language: dto.language ?? 'en',
      role,
    });
    return this.users.save(user);
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.getOrFail(id);
    if (dto.email && dto.email.toLowerCase() !== user.email) {
      await this.assertUnique(undefined, dto.email);
      user.email = dto.email.toLowerCase();
    }
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.phone !== undefined) user.phone = dto.phone || null;
    if (dto.language !== undefined) user.language = dto.language;
    if (dto.password) user.passwordHash = await hash(dto.password, PASSWORD_HASH_ROUNDS);

    const demotingAdmin = dto.role !== undefined && user.role === UserRole.Admin && dto.role !== UserRole.Admin;
    const deactivatingAdmin = dto.isActive === false && user.role === UserRole.Admin && user.isActive;
    if ((demotingAdmin || deactivatingAdmin) && (await this.countActiveAdmins()) <= 1) {
      throw this.lastAdminError();
    }
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    return this.users.save(user);
  }

  async remove(id: number, actor: AuthenticatedUser): Promise<void> {
    if (id === actor.id) {
      throw new BadRequestException(this.i18n.translate('errors.cannotDeleteSelf'), { errorCode: 'DELETE_SELF' });
    }
    const user = await this.getOrFail(id);
    if (user.role === UserRole.Admin && (await this.countActiveAdmins()) <= 1) {
      throw this.lastAdminError();
    }
    await this.users.remove(user);
  }

  async setPassword(user: User, password: string): Promise<User> {
    user.passwordHash = await hash(password, PASSWORD_HASH_ROUNDS);
    return this.users.save(user);
  }

  async touchLastLogin(user: User): Promise<void> {
    await this.users.update({ id: user.id }, { lastLogin: new Date() });
  }

  count(): Promise<number> {
    return this.users.count();
  }

  countActiveAdmins(): Promise<number> {
    return this.users.count({ where: { role: UserRole.Admin, isActive: true } });
  }

  toAuthenticatedUser(user: User): AuthenticatedUser {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      language: user.language,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  private lastAdminError(): BadRequestException {
    return new BadRequestException(this.i18n.translate('errors.cannotDemoteLastAdmin'), { errorCode: 'LAST_ADMIN' });
  }

  private async assertUnique(username?: string, email?: string): Promise<void> {
    if (username && (await this.users.exists({ where: { username } }))) {
      throw new ConflictException(this.i18n.translate('errors.usernameTaken'), { errorCode: 'USERNAME_TAKEN' });
    }
    if (email && (await this.users.exists({ where: { email: email.toLowerCase() } }))) {
      throw new ConflictException(this.i18n.translate('errors.emailTaken'), { errorCode: 'EMAIL_TAKEN' });
    }
  }
}
