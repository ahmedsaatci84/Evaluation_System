import { Injectable } from '@nestjs/common';
import { LocaleResolver, type LocaleResolverInput } from '@nestjs/i18n';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';

/**
 * Fallback locale resolver: when `Accept-Language` yields nothing usable,
 * use the language stored on the authenticated user's profile.
 */
@Injectable()
export class UserLocaleResolver extends LocaleResolver {
  readonly afterGuards = true;

  resolve({ executionContext }: LocaleResolverInput): string | undefined {
    const request = executionContext?.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    return request?.user?.language || undefined;
  }
}
