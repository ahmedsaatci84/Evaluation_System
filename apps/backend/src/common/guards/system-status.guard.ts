import { type CanActivate, type ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BYPASS_MAINTENANCE_KEY } from '../decorators/bypass-maintenance.decorator.js';
import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { UserRole } from '../enums/role.enum.js';
import { SystemService } from '../../modules/system/system.service.js';

/**
 * Port of Django's `SystemStatusMiddleware`: when the system is closed, only admins
 * (and only if `allowAdminAccess` is on) may use the API. Everyone else gets 503
 * with `errorCode: SYSTEM_CLOSED`, which the Angular app turns into the maintenance page.
 */
@Injectable()
export class SystemStatusGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly systemService: SystemService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets) ||
      this.reflector.getAllAndOverride<boolean>(BYPASS_MAINTENANCE_KEY, targets)
    ) {
      return true;
    }

    const settings = await this.systemService.getCached();
    if (settings.isSystemOpen) return true;

    const user = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>().user;
    if (settings.allowAdminAccess && user?.role === UserRole.Admin) return true;

    throw new ServiceUnavailableException(
      {
        message: settings.closureMessage ?? 'The system is currently closed for maintenance.',
        errorCode: 'SYSTEM_CLOSED',
        closureEndDate: settings.closureEndDate,
      },
      { errorCode: 'SYSTEM_CLOSED' },
    );
  }
}
