import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { ContactsService } from './contacts.service.js';
import { ContactQueryDto, CreateContactDto, UpdateContactDto } from './dto/contact.dto.js';

@ApiTags('contacts')
@Controller('contacts')
export class ContactsController {
  constructor(private readonly service: ContactsService) {}

  /** Public contact form (Django `/contact/`). */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  create(@Body() dto: CreateContactDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Get()
  list(@Query() query: ContactQueryDto) {
    return this.service.list(query);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Get('unread-count')
  async unreadCount() {
    return { unread: await this.service.unreadCount() };
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getOrFail(id);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateContactDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  markRead(@Param('id', ParseIntPipe) id: number) {
    return this.service.setRead(id, true);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin, UserRole.User)
  @Post(':id/unread')
  @HttpCode(HttpStatus.OK)
  markUnread(@Param('id', ParseIntPipe) id: number) {
    return this.service.setRead(id, false);
  }

  @ApiBearerAuth('access-token')
  @Roles(UserRole.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
