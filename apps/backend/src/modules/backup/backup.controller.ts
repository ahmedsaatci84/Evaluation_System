import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { BypassMaintenance } from '../../common/decorators/bypass-maintenance.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { BackupService } from './backup.service.js';

@ApiTags('backup')
@ApiBearerAuth('access-token')
@Roles(UserRole.Admin)
@BypassMaintenance()
@Controller('backup')
export class BackupController {
  constructor(private readonly service: BackupService) {}

  @Get()
  overview() {
    return this.service.overview();
  }

  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post()
  create() {
    return this.service.create();
  }

  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post(':filename/restore')
  @HttpCode(HttpStatus.OK)
  restore(@Param('filename') filename: string) {
    return this.service.restore(filename);
  }

  @Get(':filename/download')
  async download(@Param('filename') filename: string, @Res({ passthrough: true }) res: Response) {
    const file = await this.service.download(filename);
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Content-Length': String(file.size),
    });
    return new StreamableFile(file.stream);
  }

  @Delete(':filename')
  remove(@Param('filename') filename: string) {
    return this.service.remove(filename);
  }
}
