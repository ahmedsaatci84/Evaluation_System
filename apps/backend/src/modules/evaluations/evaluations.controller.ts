import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { CreateEvaluationDto, EvaluationQueryDto, UpdateEvaluationDto } from './dto/evaluation.dto.js';
import { EvaluationsService } from './evaluations.service.js';

@ApiTags('evaluations')
@ApiBearerAuth('access-token')
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly service: EvaluationsService) {}

  /** Any authenticated user. */
  @ApiOperation({ summary: 'The 15 evaluation questions (Arabic) and the rating range' })
  @Get('questions')
  questions() {
    return this.service.questions();
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Get()
  list(@Query() query: EvaluationQueryDto) {
    return this.service.list(query);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getOrFail(id);
  }

  /** Guests may create evaluations (Django `guest_can_create_evaluation`). */
  @Post()
  create(@Body() dto: CreateEvaluationDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.create(dto, actor);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEvaluationDto) {
    return this.service.update(id, dto);
  }

  @Roles(UserRole.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
