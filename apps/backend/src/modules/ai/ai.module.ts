import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContactsModule } from '../contacts/contacts.module.js';
import { Course } from '../courses/entities/course.entity.js';
import { DashboardModule } from '../dashboard/dashboard.module.js';
import { Evaluation } from '../evaluations/entities/evaluation.entity.js';
import { ProfessorsModule } from '../professors/professors.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Evaluation, Course]), ProfessorsModule, ContactsModule, DashboardModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
