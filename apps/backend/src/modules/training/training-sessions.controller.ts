import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import {
  AvailableParticipantsQueryDto,
  CreateTrainingSessionDto,
  TrainingParticipantsQueryDto,
  TrainingSessionQueryDto,
  UpdateTrainingSessionDto,
} from './dto/training.dto.js';
import { TrainingSessionsService } from './training-sessions.service.js';

@ApiTags('training-sessions')
@ApiBearerAuth('access-token')
@Controller('training-sessions')
export class TrainingSessionsController {
  constructor(private readonly service: TrainingSessionsService) {}

  @Roles(UserRole.Admin, UserRole.User)
  @Get()
  list(@Query() query: TrainingSessionQueryDto) {
    return this.service.list(query);
  }

  /** Any authenticated user (guests need it for the evaluation form). */
  @ApiOperation({ summary: 'Active training sessions for dropdowns' })
  @Get('options')
  options() {
    return this.service.options(true);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getOrFail(id);
  }

  /** Any authenticated user: enrolled participants who may still submit an evaluation. */
  @ApiOperation({ summary: 'Enrolled participants without an evaluation for this session' })
  @Get(':id/participants')
  participants(@Param('id', ParseIntPipe) id: number, @Query() query: TrainingParticipantsQueryDto) {
    return this.service.participantsForEvaluation(id, query.evaluationId);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @ApiOperation({ summary: 'Participants not yet enrolled in this session' })
  @Get(':id/available-participants')
  availableParticipants(@Param('id', ParseIntPipe) id: number, @Query() query: AvailableParticipantsQueryDto) {
    return this.service.availableParticipants(id, query);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Post()
  create(@Body() dto: CreateTrainingSessionDto) {
    return this.service.create(dto);
  }

  @Roles(UserRole.Admin, UserRole.User)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTrainingSessionDto) {
    return this.service.update(id, dto);
  }

  @Roles(UserRole.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
