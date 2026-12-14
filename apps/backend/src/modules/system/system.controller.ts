import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BypassMaintenance } from '../../common/decorators/bypass-maintenance.decorator.js';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { UpdateSystemSettingsDto } from './dto/system-settings.dto.js';
import { SystemService } from './system.service.js';

@ApiTags('system')
@BypassMaintenance()
@Controller('system')
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  /** Public: the maintenance page reads the closure message and expected end date from here. */
  @Public()
  @Get('status')
  status() {
    return this.systemService.publicStatus();
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin)
  @Get('settings')
  settings() {
    return this.systemService.getSettings();
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin)
  @Put('settings')
  update(@Body() dto: UpdateSystemSettingsDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.systemService.update(dto, actor);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin)
  @Post('toggle')
  @HttpCode(HttpStatus.OK)
  toggle(@CurrentUser() actor: AuthenticatedUser) {
    return this.systemService.toggle(actor);
  }
}
