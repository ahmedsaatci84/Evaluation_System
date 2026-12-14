import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth('access-token')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  /** Statistics home page (Django `/`), now login-only. */
  @Get('home')
  home() {
    return this.service.home();
  }

  /** Personal dashboard (Django `/dashboard/`). */
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.service.me(user);
  }
}
