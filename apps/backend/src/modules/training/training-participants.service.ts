import { ConflictException, Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import type { Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applyActiveFilter, applySearch, paginate } from '../../common/utils/query.utils.js';
import { ParticipantsService } from '../participants/participants.service.js';
import {
  CreateTrainingParticipantDto,
  TrainingParticipantQueryDto,
  UpdateTrainingParticipantDto,
} from './dto/training.dto.js';
import { TrainingParticipant } from './entities/training-participant.entity.js';
import { TrainingSessionsService } from './training-sessions.service.js';

@Injectable()
export class TrainingParticipantsService {
  constructor(
    @InjectRepository(TrainingParticipant) private readonly repo: Repository<TrainingParticipant>,
    private readonly sessions: TrainingSessionsService,
    private readonly participants: ParticipantsService,
    private readonly i18n: I18nService,
  ) {}

  private baseQuery() {
    return this.repo
      .createQueryBuilder('tp')
      .leftJoinAndSelect('tp.train', 'train')
      .leftJoinAndSelect('train.course', 'course')
      .leftJoinAndSelect('train.professor', 'professor')
      .leftJoinAndSelect('tp.participant', 'participant');
  }

  list(query: TrainingParticipantQueryDto): Promise<Paginated<TrainingParticipant>> {
    const qb = this.baseQuery();
    applySearch(qb, query.search, ['participant.participant_name', 'course.course_name', 'train.train_id']);
    if (query.trainId) qb.andWhere('tp.train_id = :trainId', { trainId: query.trainId });
    if (query.participantId) qb.andWhere('tp.participant_id = :participantId', { participantId: query.participantId });
    applyActiveFilter(qb, 'tp', query.isActive);
    return paginate(
      qb,
      query,
      {
        evaluationDate: 'tp.evaluation_date',
        trainParticipantId: 'tp.train_participant_id',
        participant: 'participant.participant_name',
        train: 'train.train_id',
        isActive: 'tp.is_active',
      },
      { key: 'evaluationDate', order: 'DESC' },
      { expression: 'tp.train_participant_id', order: 'DESC' },
    );
  }

  async getOrFail(id: number): Promise<TrainingParticipant> {
    const item = await this.baseQuery().where('tp.train_participant_id = :id', { id }).getOne();
    if (!item) throw notFound(this.i18n, 'trainingParticipant');
    return item;
  }

  async create(dto: CreateTrainingParticipantDto): Promise<{ item: TrainingParticipant; message: string }> {
    await this.sessions.getOrFail(dto.trainId);
    await this.participants.getOrFail(dto.participantId);
    await this.assertNotEnrolled(dto.trainId, dto.participantId);
    const saved = await this.repo.save(
      this.repo.create({
        trainId: dto.trainId,
        participantId: dto.participantId,
        evaluationDate: dto.evaluationDate ?? null,
        isActive: dto.isActive ?? true,
      }),
    );
    return {
      item: await this.getOrFail(saved.trainParticipantId),
      message: entityMessage(this.i18n, 'created', 'trainingParticipant'),
    };
  }

  async update(id: number, dto: UpdateTrainingParticipantDto): Promise<{ item: TrainingParticipant; message: string }> {
    const item = await this.getOrFail(id);
    await this.sessions.getOrFail(dto.trainId);
    await this.participants.getOrFail(dto.participantId);
    await this.assertNotEnrolled(dto.trainId, dto.participantId, id);
    item.trainId = dto.trainId;
    item.participantId = dto.participantId;
    item.evaluationDate = dto.evaluationDate ?? null;
    item.isActive = dto.isActive ?? true;
    await this.repo.save(item);
    return {
      item: await this.getOrFail(id),
      message: entityMessage(this.i18n, 'updated', 'trainingParticipant'),
    };
  }

  async remove(id: number): Promise<{ message: string }> {
    const item = await this.getOrFail(id);
    await this.repo.remove(item);
    return { message: entityMessage(this.i18n, 'deleted', 'trainingParticipant') };
  }

  private async assertNotEnrolled(trainId: number, participantId: number, exceptId?: number): Promise<void> {
    const exists = await this.repo.exists({
      where: { trainId, participantId, ...(exceptId ? { trainParticipantId: Not(exceptId) } : {}) },
    });
    if (exists) {
      throw new ConflictException(this.i18n.translate('errors.duplicateEnrolment'), { errorCode: 'DUPLICATE_ENROLMENT' });
    }
  }
}
