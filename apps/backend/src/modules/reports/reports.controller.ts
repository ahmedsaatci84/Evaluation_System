import { Controller, Get, NotFoundException, Param, ParseIntPipe, Res, StreamableFile } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { EvaluationsService } from '../evaluations/evaluations.service.js';
import { ProfessorsService } from '../professors/professors.service.js';
import { TrainingSessionsService } from '../training/training-sessions.service.js';
import { PdfService } from './pdf.service.js';

function pdfResponse(res: Response, buffer: Buffer, filename: string): StreamableFile {
  const ascii = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    'Content-Length': String(buffer.length),
  });
  return new StreamableFile(buffer);
}

/** A name for use inside a filename: whitespace becomes `_`, a missing name becomes `Unknown`. */
function fileNamePart(name: string | null | undefined): string {
  return (name ?? 'Unknown').replace(/\s+/g, '_');
}

@ApiTags('reports')
@ApiBearerAuth('access-token')
@ApiProduces('application/pdf')
@Roles(UserRole.Admin, UserRole.User)
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly pdf: PdfService,
    private readonly evaluations: EvaluationsService,
    private readonly professors: ProfessorsService,
    private readonly sessions: TrainingSessionsService,
    private readonly i18n: I18nService,
  ) {}

  /** Django `/evaluations/<pk>/download-pdf/`. */
  @Get('evaluations/:id/pdf')
  async evaluation(@Param('id', ParseIntPipe) id: number, @Res({ passthrough: true }) res: Response) {
    const evaluation = await this.evaluations.getOrFail(id);
    const buffer = await this.pdf.evaluationReport(evaluation);
    const participant = fileNamePart(evaluation.participant?.participantName);
    return pdfResponse(res, buffer, `Evaluation_${evaluation.id}_${participant}_Train${evaluation.trainId ?? 'NA'}.pdf`);
  }

  /** Django `/professors/<pk>/download-pdf/` (now login-only). */
  @Get('professors/:id/pdf')
  async professor(@Param('id', ParseIntPipe) id: number, @Res({ passthrough: true }) res: Response) {
    const professor = await this.professors.getOrFail(id);
    const buffer = await this.pdf.professorReport(professor);
    const name = fileNamePart(professor.profName);
    return pdfResponse(res, buffer, `Professor_${professor.profId}_${name}.pdf`);
  }

  /** Django `/training/<pk>/download-evaluations-pdf/`. */
  @Get('training-sessions/:id/evaluations/pdf')
  async training(@Param('id', ParseIntPipe) id: number, @Res({ passthrough: true }) res: Response) {
    const train = await this.sessions.getOrFail(id);
    const evaluations = await this.evaluations.forTraining(id);
    if (evaluations.length === 0) {
      throw new NotFoundException(this.i18n.translate('errors.noEvaluationsForTraining'), {
        errorCode: 'NO_EVALUATIONS',
      });
    }
    const buffer = await this.pdf.trainingReport(train, evaluations);
    const name = fileNamePart(train.course?.courseName);
    return pdfResponse(res, buffer, `Training_${train.trainId}_${name}_Evaluations.pdf`);
  }
}
