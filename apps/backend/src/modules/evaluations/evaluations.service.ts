import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import type { Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { ParticipantsService } from '../participants/participants.service.js';
import { TrainingParticipant } from '../training/entities/training-participant.entity.js';
import { TrainingSessionsService } from '../training/training-sessions.service.js';
import { CreateEvaluationDto, EvaluationQueryDto, UpdateEvaluationDto } from './dto/evaluation.dto.js';
import { Evaluation } from './entities/evaluation.entity.js';
import { EVALUATION_QUESTIONS, QUESTION_KEYS, RATING_MAX, RATING_MIN } from './evaluation-questions.js';

@Injectable()
export class EvaluationsService {
  constructor(
    @InjectRepository(Evaluation) private readonly repo: Repository<Evaluation>,
    @InjectRepository(TrainingParticipant) private readonly enrolments: Repository<TrainingParticipant>,
    private readonly sessions: TrainingSessionsService,
    private readonly participants: ParticipantsService,
    private readonly i18n: I18nService,
    private readonly events: EventEmitter2,
  ) {}

  questions() {
    return {
      ratingMin: RATING_MIN,
      ratingMax: RATING_MAX,
      questions: EVALUATION_QUESTIONS.map((text, index) => ({ key: QUESTION_KEYS[index], number: index + 1, text })),
    };
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.participant', 'participant')
      .leftJoinAndSelect('e.train', 'train')
      .leftJoinAndSelect('train.course', 'course')
      .leftJoinAndSelect('train.professor', 'professor')
      .leftJoinAndSelect('train.location', 'location');
  }

  list(query: EvaluationQueryDto): Promise<Paginated<Evaluation>> {
    const qb = this.baseQuery();
    applySearch(qb, query.search, [
      'e.id',
      'participant.participant_name',
      'train.train_id',
      'course.course_name',
      'professor.prof_name',
      'location.location_name',
    ]);
    if (query.trainId) qb.andWhere('e.train_id = :trainId', { trainId: query.trainId });
    if (query.participantId) qb.andWhere('e.participant_id = :participantId', { participantId: query.participantId });
    if (query.professorId) qb.andWhere('train.professor_id = :professorId', { professorId: query.professorId });
    return paginate(
      qb,
      query,
      {
        id: 'e.id',
        participant: 'participant.participant_name',
        trainId: 'train.train_id',
        trainDate: 'train.train_date',
        course: 'course.course_name',
        professor: 'professor.prof_name',
        createdAt: 'e.created_at',
      },
      { key: 'id', order: 'DESC' },
    );
  }

  async getOrFail(id: number): Promise<Evaluation> {
    const evaluation = await this.baseQuery().where('e.id = :id', { id }).getOne();
    if (!evaluation) throw notFound(this.i18n, 'evaluation');
    return evaluation;
  }

  /** Every role may submit an evaluation (Django `guest_can_create_evaluation`). */
  async create(dto: CreateEvaluationDto, actor: AuthenticatedUser): Promise<{ item: Evaluation; message: string }> {
    await this.validateTarget(dto.trainId, dto.participantId);
    const evaluation = this.repo.create({
      participantId: dto.participantId,
      trainId: dto.trainId,
      evQNotes: dto.evQNotes ?? null,
      createdById: actor.id,
    });
    this.applyRatings(evaluation, dto);
    const saved = await this.repo.save(evaluation);
    this.events.emit('evaluation.created', { evaluationId: saved.id, trainId: dto.trainId, userId: actor.id });
    return {
      item: await this.getOrFail(saved.id),
      message: entityMessage(this.i18n, 'created', 'evaluation'),
    };
  }

  async update(id: number, dto: UpdateEvaluationDto): Promise<{ item: Evaluation; message: string }> {
    const evaluation = await this.getOrFail(id);
    await this.validateTarget(dto.trainId, dto.participantId, id);
    evaluation.participantId = dto.participantId;
    evaluation.trainId = dto.trainId;
    evaluation.evQNotes = dto.evQNotes ?? null;
    this.applyRatings(evaluation, dto);
    await this.repo.save(evaluation);
    return {
      item: await this.getOrFail(id),
      message: entityMessage(this.i18n, 'updated', 'evaluation'),
    };
  }

  async remove(id: number): Promise<{ message: string }> {
    const evaluation = await this.getOrFail(id);
    await this.repo.remove(evaluation);
    return { message: entityMessage(this.i18n, 'deleted', 'evaluation') };
  }

  /** Evaluations of one training session, used by the PDF report. */
  forTraining(trainId: number): Promise<Evaluation[]> {
    return this.baseQuery().where('e.train_id = :trainId', { trainId }).orderBy('e.id', 'ASC').getMany();
  }

  count(): Promise<number> {
    return this.repo.count();
  }

  private applyRatings(evaluation: Evaluation, dto: CreateEvaluationDto): void {
    for (const key of QUESTION_KEYS) {
      evaluation[key] = dto[key];
    }
  }

  private async validateTarget(trainId: number, participantId: number, exceptId?: number): Promise<void> {
    await this.sessions.getOrFail(trainId);
    await this.participants.getOrFail(participantId);

    const enrolled = await this.enrolments.exists({ where: { trainId, participantId } });
    if (!enrolled) {
      throw new ConflictException(this.i18n.translate('errors.participantNotEnrolled'), {
        errorCode: 'PARTICIPANT_NOT_ENROLLED',
      });
    }

    const duplicate = await this.repo.exists({
      where: { trainId, participantId, ...(exceptId ? { id: Not(exceptId) } : {}) },
    });
    if (duplicate) {
      throw new ConflictException(this.i18n.translate('errors.duplicateEvaluation'), {
        errorCode: 'DUPLICATE_EVALUATION',
      });
    }
  }
}
