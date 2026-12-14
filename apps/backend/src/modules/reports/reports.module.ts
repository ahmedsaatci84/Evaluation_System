import { Module } from '@nestjs/common';
import { EvaluationsModule } from '../evaluations/evaluations.module.js';
import { ProfessorsModule } from '../professors/professors.module.js';
import { TrainingModule } from '../training/training.module.js';
import { PdfService } from './pdf.service.js';
import { ReportsController } from './reports.controller.js';

@Module({
  imports: [EvaluationsModule, ProfessorsModule, TrainingModule],
  controllers: [ReportsController],
  providers: [PdfService],
  exports: [PdfService],
})
export class ReportsModule {}
