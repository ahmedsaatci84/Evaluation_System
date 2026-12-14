import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import {
  CreateTrainingParticipantDto,
  TrainingParticipantQueryDto,
  UpdateTrainingParticipantDto,
} from './dto/training.dto.js';
import { TrainingParticipantsService } from './training-participants.service.js';

@ApiTags('training-participants')
@ApiBearerAuth('access-token')
@Roles(UserRole.Admin, UserRole.User)
@Controller('training-participants')
export class TrainingParticipantsController {
  constructor(private readonly service: TrainingParticipantsService) {}

  @Get()
  list(@Query() query: TrainingParticipantQueryDto) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getOrFail(id);
  }

  @Post()
  create(@Body() dto: CreateTrainingParticipantDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTrainingParticipantDto) {
    return this.service.update(id, dto);
  }

  @Roles(UserRole.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
