import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import passportJwt from 'passport-jwt';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { UsersService } from '../users/users.service.js';
import type { AccessTokenPayload } from './auth.service.js';

const { Strategy, ExtractJwt } = passportJwt;

/** Validates the bearer access token and loads a fresh user row so role changes apply immediately. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.accessSecret'),
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(Number(payload.sub));
    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }
    return this.usersService.toAuthenticatedUser(user);
  }
}
