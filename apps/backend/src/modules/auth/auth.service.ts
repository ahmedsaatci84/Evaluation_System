import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { I18nService } from '@nestjs/i18n';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare } from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { ChangePasswordDto, LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto.js';
import { RefreshToken } from './entities/refresh-token.entity.js';

export interface AccessTokenPayload {
  sub: number;
  username: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

export interface AuthResult extends AuthTokens {
  user: User;
  message?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly i18n: I18nService,
    private readonly events: EventEmitter2,
  ) {}

  /** Self-registration always creates a `guest`; an admin promotes the account later. */
  async register(dto: RegisterDto, userAgent?: string): Promise<AuthResult> {
    if (dto.password !== dto.passwordConfirm) {
      throw new BadRequestException(this.i18n.translate('errors.passwordMismatch'), {
        errorCode: 'PASSWORD_MISMATCH',
      });
    }
    const user = await this.usersService.create(dto, UserRole.Guest);
    this.events.emit('user.created', { userId: user.id, username: user.username });
    const tokens = await this.issueTokens(user, userAgent);
    return { ...tokens, user, message: this.i18n.translate('messages.accountCreated') };
  }

  async login(dto: LoginDto, userAgent?: string): Promise<AuthResult> {
    const user = await this.usersService.findByUsername(dto.username);
    const valid = user ? await compare(dto.password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new UnauthorizedException(this.i18n.translate('errors.invalidCredentials'), {
        errorCode: 'INVALID_CREDENTIALS',
      });
    }
    if (!user.isActive) {
      throw new UnauthorizedException(this.i18n.translate('errors.accountDisabled'), { errorCode: 'ACCOUNT_DISABLED' });
    }
    await this.usersService.touchLastLogin(user);
    const tokens = await this.issueTokens(user, userAgent);
    return {
      ...tokens,
      user,
      message: this.i18n.translate('messages.welcomeBack', { args: { username: user.username } }),
    };
  }

  /** Rotates the refresh token: the presented token is revoked and a new pair is issued. */
  async refresh(rawToken: string, userAgent?: string): Promise<AuthResult> {
    const stored = await this.refreshTokens.findOne({
      where: { tokenHash: this.hashToken(rawToken), revokedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      relations: { user: true },
    });
    if (!stored || !stored.user?.isActive) {
      throw new UnauthorizedException(this.i18n.translate('errors.invalidRefreshToken'), {
        errorCode: 'INVALID_REFRESH_TOKEN',
      });
    }
    stored.revokedAt = new Date();
    await this.refreshTokens.save(stored);
    const tokens = await this.issueTokens(stored.user, userAgent);
    return { ...tokens, user: stored.user };
  }

  async logout(rawToken: string | undefined): Promise<{ message: string }> {
    if (rawToken) {
      await this.refreshTokens.update({ tokenHash: this.hashToken(rawToken), revokedAt: IsNull() }, { revokedAt: new Date() });
    }
    return { message: this.i18n.translate('messages.loggedOut') };
  }

  async logoutEverywhere(userId: number): Promise<void> {
    await this.refreshTokens.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  me(current: AuthenticatedUser): Promise<User> {
    return this.usersService.getOrFail(current.id);
  }

  async updateProfile(current: AuthenticatedUser, dto: UpdateProfileDto): Promise<{ user: User; message: string }> {
    const user = await this.usersService.update(current.id, dto);
    return { user, message: this.i18n.translate('messages.profileUpdated') };
  }

  async changePassword(current: AuthenticatedUser, dto: ChangePasswordDto): Promise<{ message: string }> {
    if (dto.newPassword !== dto.newPasswordConfirm) {
      throw new BadRequestException(this.i18n.translate('errors.passwordMismatch'), {
        errorCode: 'PASSWORD_MISMATCH',
      });
    }
    const user = await this.usersService.getOrFail(current.id);
    if (!(await compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException(this.i18n.translate('errors.currentPasswordWrong'), {
        errorCode: 'CURRENT_PASSWORD_WRONG',
      });
    }
    await this.usersService.setPassword(user, dto.newPassword);
    await this.logoutEverywhere(user.id);
    return { message: this.i18n.translate('messages.passwordChanged') };
  }

  private async issueTokens(user: User, userAgent?: string): Promise<AuthTokens> {
    const payload: AccessTokenPayload = { sub: user.id, username: user.username, role: user.role };
    const expiresIn = this.config.get<string>('jwt.accessTtl', '15m');
    const accessToken = await this.jwt.signAsync(
      { ...payload },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: expiresIn as JwtSignOptions['expiresIn'],
      },
    );

    const refreshToken = randomBytes(48).toString('hex');
    const ttlDays = this.config.get<number>('jwt.refreshTtlDays', 14);
    await this.refreshTokens.save(
      this.refreshTokens.create({
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000),
        userAgent: userAgent?.slice(0, 255) ?? null,
      }),
    );
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn };
  }

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token + this.config.get<string>('jwt.refreshSecret', ''))
      .digest('hex');
  }
}
