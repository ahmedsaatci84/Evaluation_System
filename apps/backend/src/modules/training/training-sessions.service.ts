import { Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { activeCondition, applyActiveFilter, applySearch, paginate } from '../../common/utils/query.utils.js';
import { CoursesService } from '../courses/courses.service.js';
import { Participant } from '../participants/entities/participant.entity.js';
import { LocationsService } from '../locations/locations.service.js';
import { ProfessorsService } from '../professors/professors.service.js';
import {
  AvailableParticipantsQueryDto,
  CreateTrainingSessionDto,
  TrainingSessionQueryDto,
  UpdateTrainingSessionDto,
} from './dto/training.dto.js';
import { TrainingParticipant } from './entities/training-participant.entity.js';
import { TrainingSession } from './entities/training-session.entity.js';

export interface ParticipantOption {
  id: number;
  name: string;
}

/** Raw `SELECT participant_id AS id, participant_name AS name` row (MySQL returns bigint as a string). */
interface ParticipantOptionRow {
  id: string;
  name: string;
}

function toParticipantOptions(rows: ParticipantOptionRow[]): ParticipantOption[] {
  return rows.map((row) => ({ id: Number(row.id), name: row.name }));
}

@Injectable()
export class TrainingSessionsService {
  constructor(
    @InjectRepository(TrainingSession) private readonly repo: Repository<TrainingSession>,
    @InjectRepository(TrainingParticipant) private readonly enrolments: Repository<TrainingParticipant>,
    @InjectRepository(Participant) private readonly participants: Repository<Participant>,
    private readonly courses: CoursesService,
    private readonly professors: ProfessorsService,
    private readonly locations: LocationsService,
    private readonly i18n: I18nService,
  ) {}

  private baseQuery() {
    return this.repo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.course', 'course')
      .leftJoinAndSelect('t.professor', 'professor')
      .leftJoinAndSelect('t.location', 'location');
  }

  list(query: TrainingSessionQueryDto): Promise<Paginated<TrainingSession>> {
    const qb = this.baseQuery();
    applySearch(qb, query.search, ['course.course_name', 'professor.prof_name', 'location.location_name', 't.train_id']);
    applyActiveFilter(qb, 't', query.isActive);
    if (query.professorId) qb.andWhere('t.professor_id = :professorId', { professorId: query.professorId });
    if (query.courseId) qb.andWhere('t.course_id = :courseId', { courseId: query.courseId });
    return paginate(
      qb,
      query,
      {
        trainDate: 't.train_date',
        trainId: 't.train_id',
        course: 'course.course_name',
        professor: 'professor.prof_name',
        location: 'location.location_name',
        isActive: 't.is_active',
      },
      { key: 'trainDate', order: 'DESC' },
      { expression: 't.train_id', order: 'DESC' },
    );
  }

  /** Active sessions for dropdowns (evaluation + enrolment forms). */
  options(activeOnly = true): Promise<TrainingSession[]> {
    const qb = this.baseQuery();
    if (activeOnly) qb.where(activeCondition('t'));
    return qb.orderBy('t.train_date', 'DESC').addOrderBy('t.train_id', 'DESC').getMany();
  }

  async getOrFail(trainId: number): Promise<TrainingSession> {
    const session = await this.baseQuery().where('t.train_id = :trainId', { trainId }).getOne();
    if (!session) throw notFound(this.i18n, 'trainingSession');
    return session;
  }

  async create(dto: CreateTrainingSessionDto): Promise<{ item: TrainingSession; message: string }> {
    await this.assertRelations(dto);
    const saved = await this.repo.save(
      this.repo.create({
        courseId: dto.courseId ?? null,
        professorId: dto.professorId ?? null,
        locationId: dto.locationId ?? null,
        trainDate: dto.trainDate ?? null,
        isActive: dto.isActive ?? true,
      }),
    );
    return {
      item: await this.getOrFail(saved.trainId),
      message: entityMessage(this.i18n, 'created', 'trainingSession'),
    };
  }

  async update(trainId: number, dto: UpdateTrainingSessionDto): Promise<{ item: TrainingSession; message: string }> {
    const session = await this.getOrFail(trainId);
    await this.assertRelations(dto);
    session.courseId = dto.courseId ?? null;
    session.professorId = dto.professorId ?? null;
    session.locationId = dto.locationId ?? null;
    session.trainDate = dto.trainDate ?? null;
    session.isActive = dto.isActive ?? true;
    await this.repo.save(session);
    return {
      item: await this.getOrFail(trainId),
      message: entityMessage(this.i18n, 'updated', 'trainingSession'),
    };
  }

  async remove(trainId: number): Promise<{ message: string }> {
    const session = await this.getOrFail(trainId);
    await this.repo.remove(session);
    return { message: entityMessage(this.i18n, 'deleted', 'trainingSession') };
  }

  /**
   * Port of `/api/training/<id>/participants/`: enrolled, active participants of the session
   * who have not yet submitted an evaluation (the evaluation being edited is ignored).
   */
  async participantsForEvaluation(trainId: number, evaluationId?: number): Promise<ParticipantOption[]> {
    await this.getOrFail(trainId);
    const qb = this.enrolments
      .createQueryBuilder('tp')
      .innerJoin('tp.participant', 'p')
      .select(['p.participant_id AS id', 'p.participant_name AS name'])
      .where('tp.train_id = :trainId', { trainId })
      .andWhere(activeCondition('tp'))
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM evaluations e
          WHERE e.train_id = tp.train_id AND e.participant_id = tp.participant_id
          ${evaluationId ? 'AND e.id <> :evaluationId' : ''}
        )`,
        evaluationId ? { evaluationId } : {},
      )
      .orderBy('p.participant_name', 'ASC');
    return toParticipantOptions(await qb.getRawMany<ParticipantOptionRow>());
  }

  /**
   * Port of `/api/training/<id>/available-participants/`: participants not yet enrolled in the session.
   * Adds `search` + `limit` because the participant table is large.
   */
  async availableParticipants(trainId: number, query: AvailableParticipantsQueryDto): Promise<ParticipantOption[]> {
    await this.getOrFail(trainId);
    const qb = this.participants
      .createQueryBuilder('p')
      .select(['p.participant_id AS id', 'p.participant_name AS name'])
      .where(
        `NOT EXISTS (
          SELECT 1 FROM training_participants tp
          WHERE tp.train_id = :trainId AND tp.participant_id = p.participant_id
          ${query.trainParticipantId ? 'AND tp.train_participant_id <> :trainParticipantId' : ''}
        )`,
        { trainId, trainParticipantId: query.trainParticipantId },
      );
    applySearch(qb, query.search, ['p.participant_name', 'p.participant_id']);
    const rows = await qb
      .orderBy('p.participant_name', 'ASC')
      .limit(Math.min(Math.max(query.limit ?? 50, 1), 500))
      .getRawMany<ParticipantOptionRow>();
    return toParticipantOptions(rows);
  }

  private async assertRelations(dto: CreateTrainingSessionDto): Promise<void> {
    if (dto.courseId) await this.courses.getOrFail(dto.courseId);
    if (dto.professorId) await this.professors.getOrFail(dto.professorId);
    if (dto.locationId) await this.locations.getOrFail(dto.locationId);
  }
}
