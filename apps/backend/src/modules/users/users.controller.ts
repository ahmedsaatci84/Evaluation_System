import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { entityMessage } from '../../common/utils/messages.utils.js';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto/user.dto.js';
import { UsersService } from './users.service.js';

/**
 * Replacement for the Django admin "Users" screen: admins manage accounts and roles here.
 * Responses use the same `{ item, message }` / `{ message }` envelope as the other resource controllers.
 */
@ApiTags('users')
@ApiBearerAuth('access-token')
@Roles(UserRole.Admin)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly i18n: I18nService,
  ) {}

  @Get()
  list(@Query() query: UserQueryDto) {
    return this.usersService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getOrFail(id);
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    const item = await this.usersService.create(dto, dto.role ?? UserRole.Guest);
    return { item, message: entityMessage(this.i18n, 'created', 'user') };
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    const item = await this.usersService.update(id, dto);
    return { item, message: entityMessage(this.i18n, 'updated', 'user') };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthenticatedUser) {
    await this.usersService.remove(id, actor);
    return { message: entityMessage(this.i18n, 'deleted', 'user') };
  }
}
