import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nContext, I18nService } from '@nestjs/i18n';
import { Evaluation } from '../evaluations/entities/evaluation.entity.js';
import { EVALUATION_QUESTIONS, RATING_MAX } from '../evaluations/evaluation-questions.js';
import { Professor } from '../professors/entities/professor.entity.js';
import { TrainingSession } from '../training/entities/training-session.entity.js';
import { INCH, PDF_COLORS, PdfCanvas } from './pdf/pdf-canvas.js';
import { resolveFonts, type ResolvedFonts } from './pdf/pdf-fonts.js';

/**
 * Port of the three ReportLab reports (single evaluation, professor card, all evaluations of a
 * training session). Layout mirrors the Django canvases; labels come from the `pdf` i18n namespace,
 * questions stay Arabic. PDFKit's y axis grows downwards, so positions are expressed from the top.
 */
@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly fonts: ResolvedFonts;

  constructor(
    config: ConfigService,
    private readonly i18n: I18nService,
    private readonly i18nContext: I18nContext,
  ) {
    this.fonts = resolveFonts(config.get<string>('pdf.fontPath'), config.get<string>('pdf.fontBoldPath'));
    if (!this.fonts.regular) {
      this.logger.warn('No Arabic-capable TrueType font found; PDF reports will fall back to Helvetica.');
    } else {
      this.logger.log(`PDF font: ${this.fonts.name} (${this.fonts.regular})`);
    }
  }

  private t(key: string, args?: Record<string, unknown>): string {
    return this.i18n.translate(`pdf.${key}`, args ? { args } : undefined);
  }

  private get rtl(): boolean {
    return this.i18nContext.locale === 'ar';
  }

  private na(): string {
    return this.t('notAvailable');
  }

  private fmtDate(value: string | Date | null | undefined): string {
    if (!value) return this.na();
    const d = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(d.getTime())) return String(value);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  }

  private ratingColor(value: number): string {
    return value >= 8 ? PDF_COLORS.green : value >= 5 ? PDF_COLORS.orange : PDF_COLORS.red;
  }

  // ───────────────────────── Evaluation report ─────────────────────────

  async evaluationReport(evaluation: Evaluation): Promise<Buffer> {
    const c = new PdfCanvas(this.fonts);
    const rtl = this.rtl;
    const W = c.width;
    const H = c.height;
    const left = INCH;
    const contentWidth = W - 2 * INCH;

    // Header band
    c.rect(0, 0, W, 2.2 * INCH, PDF_COLORS.primary);
    c.line(this.t('evaluationReportTitle'), 0, 0.75 * INCH, W, { align: 'center', font: 'bold', size: 24, color: PDF_COLORS.white, rtl });
    c.line(`${this.t('printDate')} ${this.fmtDate(new Date())}`, 0, 1.4 * INCH, W, { align: 'center', size: 11, color: PDF_COLORS.white, rtl });

    let y = 2.6 * INCH;
    c.line(this.t('evaluationInfo'), left, y, contentWidth, { font: 'bold', size: 14, color: PDF_COLORS.primary, rtl });
    y += 0.4 * INCH;

    const infoRow = (label: string, value: string) => {
      c.rect(left, y - 4, contentWidth, 0.3 * INCH, PDF_COLORS.lightGray);
      c.line(label, left + 10, y + 3, contentWidth - 20, { align: 'right', font: 'bold', size: 10, color: PDF_COLORS.primary, rtl: true });
      c.line(value, left + 10, y + 3, contentWidth - 20, { align: 'left', size: 10, rtl: false });
      y += 0.4 * INCH;
    };
    const train = evaluation.train;
    infoRow(this.t('participantName'), evaluation.participant?.participantName ?? this.na());
    infoRow(this.t('programmeName'), train?.course?.courseName ?? this.na());
    infoRow(this.t('trainerName'), train?.professor?.profName ?? this.na());
    infoRow(this.t('location'), train?.location?.locationName ?? this.na());
    infoRow(this.t('trainingDate'), this.fmtDate(train?.trainDate));
    y += 0.2 * INCH;

    c.line(this.t('ratingsTitle'), left, y, contentWidth, { font: 'bold', size: 14, color: PDF_COLORS.primary, rtl });
    y += 0.4 * INCH;

    y = this.drawQuestions(c, evaluation, y, { left, width: contentWidth, questionSize: 9, valueSize: 11, rowGap: 0.3 * INCH });

    if (evaluation.evQNotes?.trim()) {
      if (y > H - 2 * INCH) {
        c.newPage();
        y = INCH;
      }
      c.line(this.t('notes'), left, y, contentWidth, { align: 'right', font: 'bold', size: 11, color: PDF_COLORS.primary, rtl: true });
      y += 0.3 * INCH;
      y = c.paragraph(evaluation.evQNotes, left, y, contentWidth, { align: 'right', size: 9, rtl: true });
    }

    c.line(this.t('footerEvaluation', { id: evaluation.id }), 0, H - 0.6 * INCH, W, { align: 'center', size: 8, color: PDF_COLORS.gray, rtl });
    return c.finish();
  }

  /** Draws the 15 questions with values, 5-question subtotals and the grand total; returns the next y. */
  private drawQuestions(
    c: PdfCanvas,
    evaluation: Evaluation,
    y: number,
    layout: { left: number; width: number; questionSize: number; valueSize: number; rowGap: number },
  ): number {
    const H = c.height;
    const values = evaluation.values;
    let groupSum = 0;
    let groupCount = 0;
    let totalSum = 0;
    let totalCount = 0;

    const band = (text: string, color: string, size: number) => {
      if (y > H - 1.2 * INCH) {
        c.newPage();
        y = INCH;
      }
      c.rect(layout.left, y - 4, layout.width, 0.3 * INCH, color);
      c.line(text, layout.left, y + 3, layout.width, { align: 'center', font: 'bold', size, color: PDF_COLORS.white, rtl: true });
      y += 0.45 * INCH;
    };

    EVALUATION_QUESTIONS.forEach((question, index) => {
      if (y > H - 1.6 * INCH) {
        c.newPage();
        y = INCH;
      }
      const number = index + 1;
      const lines = c.wrap(`${number}. ${question}`, layout.width - 1.2 * INCH, { font: 'bold', size: layout.questionSize });
      const value = values[index];
      if (value !== null && value !== undefined) {
        c.line(String(value), layout.left + 10, y, 0.8 * INCH, { align: 'left', font: 'bold', size: layout.valueSize, color: this.ratingColor(value) });
        groupSum += value;
        totalSum += value;
        totalCount += 1;
      } else {
        c.line('N/A', layout.left + 10, y, 0.8 * INCH, { align: 'left', font: 'bold', size: layout.valueSize, color: PDF_COLORS.gray });
      }
      for (const line of lines) {
        c.line(line, layout.left + 1.2 * INCH, y, layout.width - 1.2 * INCH - 10, { align: 'right', font: 'bold', size: layout.questionSize, rtl: true });
        y += layout.questionSize * 1.5;
      }
      y += layout.rowGap - layout.questionSize * 1.5 + layout.questionSize * 0.6;
      groupCount += 1;

      if (groupCount === 5) {
        if (groupSum > 0) {
          band(
            this.t('groupTotal', { from: number - 4, to: number, sum: groupSum, avg: (groupSum / 5).toFixed(2) }),
            PDF_COLORS.accent,
            10,
          );
        }
        groupSum = 0;
        groupCount = 0;
      }
    });

    if (totalCount > 0) {
      band(
        this.t('grandTotal', { sum: totalSum, max: totalCount * RATING_MAX, avg: (totalSum / totalCount).toFixed(2) }),
        PDF_COLORS.primary,
        12,
      );
    }
    return y + 0.1 * INCH;
  }

  // ───────────────────────── Professor card ─────────────────────────

  async professorReport(professor: Professor): Promise<Buffer> {
    const c = new PdfCanvas(this.fonts);
    const rtl = this.rtl;
    const W = c.width;
    const H = c.height;
    const left = INCH;
    const contentWidth = W - 2 * INCH;
    const now = new Date();
    const time = `${String(now.getHours() % 12 || 12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;

    c.rect(0, 0, W, 2 * INCH, PDF_COLORS.primary);
    c.line(this.t('professorTitle'), 0, 0.7 * INCH, W, { align: 'center', font: 'bold', size: 28, color: PDF_COLORS.white, rtl });
    c.line(this.t('generatedAt', { date: this.fmtDate(now), time }), 0, 1.3 * INCH, W, { align: 'center', size: 12, color: PDF_COLORS.white, rtl });

    let y = 3 * INCH;
    c.hline(left, W - INCH, y, PDF_COLORS.secondary, 3);
    y += 0.5 * INCH;
    c.line(this.t('personalDetails'), left, y, contentWidth, { font: 'bold', size: 16, color: PDF_COLORS.primary, rtl });
    y += 0.5 * INCH;

    const row = (label: string, value: string) => {
      c.rect(left, y - 6, contentWidth, 0.35 * INCH, PDF_COLORS.lightGray);
      if (rtl) {
        c.line(label, left + 10, y + 2, contentWidth - 20, { align: 'right', font: 'bold', size: 12, color: PDF_COLORS.primary, rtl: true });
        c.line(value, left + 10, y + 2, contentWidth - 20, { align: 'left', size: 12, rtl: false });
      } else {
        c.line(label, left + 10, y + 2, 2 * INCH, { font: 'bold', size: 12, color: PDF_COLORS.primary });
        c.line(value, left + 2 * INCH, y + 2, contentWidth - 2 * INCH, { size: 12 });
      }
      y += 0.5 * INCH;
    };
    row(this.t('professorId'), String(professor.profId));
    row(this.t('fullName'), professor.profName ?? this.na());
    row(this.t('phone'), professor.profPhone ? String(professor.profPhone) : this.na());

    c.line(this.t('copyright', { year: now.getFullYear() }), 0, H - 0.6 * INCH, W, { align: 'center', size: 9, color: PDF_COLORS.gray, rtl });
    return c.finish();
  }

  // ───────────────────────── Training session report ─────────────────────────

  async trainingReport(train: TrainingSession, evaluations: Evaluation[]): Promise<Buffer> {
    const c = new PdfCanvas(this.fonts);
    const rtl = this.rtl;
    const W = c.width;
    const H = c.height;
    const left = 0.8 * INCH;
    const contentWidth = W - 1.6 * INCH;
    const name = train.course?.courseName ?? this.na();

    c.rect(0, 0, W, 2.5 * INCH, PDF_COLORS.primary);
    c.line(this.t('trainingReportTitle'), 0, 0.6 * INCH, W, { align: 'center', font: 'bold', size: 22, color: PDF_COLORS.white, rtl });
    c.line(this.t('programme', { name }), 0, 1.05 * INCH, W, { align: 'center', font: 'bold', size: 14, color: PDF_COLORS.white, rtl });
    c.line(
      this.t('trainingMeta', {
        professor: train.professor?.profName ?? this.na(),
        location: train.location?.locationName ?? this.na(),
        date: this.fmtDate(train.trainDate),
      }),
      0,
      1.45 * INCH,
      W,
      { align: 'center', size: 11, color: PDF_COLORS.white, rtl },
    );
    c.line(this.t('evaluationCount', { count: evaluations.length }), 0, 1.8 * INCH, W, { align: 'center', font: 'bold', size: 11, color: PDF_COLORS.white, rtl });
    c.line(`${this.t('printDate')} ${this.fmtDate(new Date())}`, 0, 2.1 * INCH, W, { align: 'center', size: 9, color: PDF_COLORS.white, rtl });

    let y = 2.9 * INCH;
    evaluations.forEach((evaluation, index) => {
      if (y > H - 4 * INCH) {
        c.newPage();
        y = INCH;
      }
      c.rect(left, y - 6, contentWidth, 0.4 * INCH, PDF_COLORS.secondary);
      c.line(
        this.t('evaluationNumber', { index: index + 1, name: evaluation.participant?.participantName ?? this.na() }),
        left,
        y + 4,
        contentWidth,
        { align: 'center', font: 'bold', size: 12, color: PDF_COLORS.white, rtl: true },
      );
      y += 0.6 * INCH;

      y = this.drawQuestions(c, evaluation, y, { left, width: contentWidth, questionSize: 8, valueSize: 10, rowGap: 0.25 * INCH });

      if (evaluation.evQNotes?.trim()) {
        if (y > H - 1.5 * INCH) {
          c.newPage();
          y = INCH;
        }
        c.line(this.t('notes'), left, y, contentWidth, { align: 'right', font: 'bold', size: 9, color: PDF_COLORS.primary, rtl: true });
        y += 0.25 * INCH;
        const lines = c.wrap(evaluation.evQNotes, contentWidth, { size: 8 }).slice(0, 3);
        for (const line of lines) {
          c.line(line, left, y, contentWidth, { align: 'right', size: 8, rtl: true });
          y += 0.18 * INCH;
        }
        y += 0.2 * INCH;
      }

      if (index < evaluations.length - 1) {
        if (y > H - INCH) {
          c.newPage();
          y = INCH;
        }
        c.hline(INCH, W - INCH, y, PDF_COLORS.separator, 1, [6, 3]);
        y += 0.4 * INCH;
      }
    });

    c.line(this.t('footerTraining', { id: train.trainId }), 0, H - 0.6 * INCH, W, { align: 'center', size: 8, color: PDF_COLORS.gray, rtl });
    return c.finish();
  }
}
