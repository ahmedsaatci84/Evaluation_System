import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository } from '@nestjs/typeorm';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsInt, IsString, MaxLength, MinLength } from 'class-validator';
import { In, Not, IsNull, Repository } from 'typeorm';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { average2, round2 } from '../../common/utils/number.utils.js';
import { ContactsService } from '../contacts/contacts.service.js';
import { Course } from '../courses/entities/course.entity.js';
import { DashboardService } from '../dashboard/dashboard.service.js';
import { Evaluation } from '../evaluations/entities/evaluation.entity.js';
import { QUESTION_COUNT, questionAverageSelects } from '../evaluations/evaluation-questions.js';
import { ProfessorsService } from '../professors/professors.service.js';
import { AiService, type ProfessorAiData } from './ai.service.js';

export class ChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  question: string;
}

export class AnalyzeNotesDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(200)
  @IsInt({ each: true })
  evaluationIds: number[];
}

/** Port of the Django `ai_*` views. Every route requires login; the LLM runs locally via Ollama. */
@ApiTags('ai')
@ApiBearerAuth('access-token')
@Throttle({ default: { limit: 20, ttl: 60_000 } })
@Controller('ai')
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly professors: ProfessorsService,
    private readonly contacts: ContactsService,
    private readonly dashboard: DashboardService,
    @InjectRepository(Evaluation) private readonly evaluations: Repository<Evaluation>,
    @InjectRepository(Course) private readonly courses: Repository<Course>,
  ) {}

  @Get('status')
  async status() {
    const available = await this.ai.isAvailable();
    return { available, model: available ? this.ai.model : null, language: this.ai.language };
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(@Body() dto: ChatDto, @CurrentUser() user: AuthenticatedUser) {
    if (!(await this.ai.isAvailable())) {
      return { response: null, available: false };
    }
    const response = await this.ai.chat(dto.question, {
      user: user.username,
      role: user.role,
      language: this.ai.language,
    });
    return { response, available: true };
  }

  @Get('professors/:id/report')
  async professorReport(@Param('id', ParseIntPipe) id: number) {
    const professor = await this.professors.getOrFail(id);
    await this.ai.assertAvailable();
    const data = await this.professorData(id, professor.profName ?? `#${professor.profId}`);
    return { report: await this.ai.professorReport(data), data };
  }

  @Get('dashboard/insights')
  async insights() {
    if (!(await this.ai.isAvailable())) {
      return { insights: null, available: false };
    }
    const home = await this.dashboard.home();
    const stats = {
      total_evaluations: home.totalEvaluations,
      recent_evaluations: home.recentEvaluations,
      total_professors: home.totalProfessors,
      total_courses: home.totalCourses,
      total_participants: home.totalParticipants,
      avg_overall_rating: home.overallAverage,
      question_averages: Object.fromEntries(home.questionAverages.map((q) => [`Q${q.number}`, q.average])),
      unread_messages: home.unreadContacts,
    };
    return { insights: await this.ai.dashboardInsights(stats), stats, available: true };
  }

  @Post('analyze-notes')
  @HttpCode(HttpStatus.OK)
  async analyzeNotes(@Body() dto: AnalyzeNotesDto) {
    await this.ai.assertAvailable();
    const rows = await this.evaluations.find({
      where: { id: In(dto.evaluationIds), evQNotes: Not(IsNull()) },
      select: { id: true, evQNotes: true },
    });
    const notes = rows.map((r) => r.evQNotes?.trim() ?? '').filter(Boolean);
    return { analysis: await this.ai.analyzeNotes(notes), notesCount: notes.length };
  }

  @Post('contacts/:id/categorize')
  @HttpCode(HttpStatus.OK)
  async categorize(@Param('id', ParseIntPipe) id: number) {
    const contact = await this.contacts.getOrFail(id);
    await this.ai.assertAvailable();
    return { categorization: await this.ai.categorizeContact(contact.subject, contact.message) };
  }

  /** Port of `AIAssistantHelper.get_professor_ai_data`, on the 1-10 scale. */
  private async professorData(professorId: number, name: string): Promise<ProfessorAiData> {
    const base = () =>
      this.evaluations
        .createQueryBuilder('e')
        .innerJoin('e.train', 't')
        .where('t.professor_id = :professorId', { professorId });
    const [row, total, notes, coursesCount] = await Promise.all([
      base().select(questionAverageSelects('e')).getRawOne<Record<string, string | null>>(),
      base().getCount(),
      base()
        .select(['e.id AS id', 'e.ev_q_notes AS notes'])
        .andWhere("e.ev_q_notes IS NOT NULL AND e.ev_q_notes <> ''")
        .orderBy('e.id', 'DESC')
        .limit(10)
        .getRawMany<{ id: string; notes: string }>(),
      this.courses.count({ where: { profId: professorId } }),
    ]);
    const questionAverages: Record<string, number> = {};
    for (let i = 1; i <= QUESTION_COUNT; i += 1) {
      const value = row?.[`q${i}`];
      questionAverages[`Q${i}`] = value ? round2(Number(value)) : 0;
    }
    const answered = Object.values(questionAverages).filter((v) => v > 0);
    return {
      name,
      total_evaluations: total,
      avg_rating: average2(answered),
      courses_count: coursesCount,
      question_averages: questionAverages,
      recent_notes: notes.map((n) => n.notes),
    };
  }
}
