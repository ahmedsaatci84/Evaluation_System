import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesModule } from '../courses/courses.module.js';
import { LocationsModule } from '../locations/locations.module.js';
import { ParticipantsModule } from '../participants/participants.module.js';
import { ProfessorsModule } from '../professors/professors.module.js';
import { TrainingParticipant } from './entities/training-participant.entity.js';
import { TrainingSession } from './entities/training-session.entity.js';
import { TrainingParticipantsController } from './training-participants.controller.js';
import { TrainingParticipantsService } from './training-participants.service.js';
import { TrainingSessionsController } from './training-sessions.controller.js';
import { TrainingSessionsService } from './training-sessions.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([TrainingSession, TrainingParticipant]),
    CoursesModule,
    ProfessorsModule,
    LocationsModule,
    ParticipantsModule,
  ],
  controllers: [TrainingSessionsController, TrainingParticipantsController],
  providers: [TrainingSessionsService, TrainingParticipantsService],
  exports: [TrainingSessionsService, TrainingParticipantsService, TypeOrmModule],
})
export class TrainingModule {}
