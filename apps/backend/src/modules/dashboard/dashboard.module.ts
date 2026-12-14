import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContactsModule } from '../contacts/contacts.module.js';
import { Course } from '../courses/entities/course.entity.js';
import { Evaluation } from '../evaluations/entities/evaluation.entity.js';
import { Location } from '../locations/entities/location.entity.js';
import { Participant } from '../participants/entities/participant.entity.js';
import { Professor } from '../professors/entities/professor.entity.js';
import { UsersModule } from '../users/users.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Evaluation, Professor, Course, Participant, Location]),
    ContactsModule,
    UsersModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
