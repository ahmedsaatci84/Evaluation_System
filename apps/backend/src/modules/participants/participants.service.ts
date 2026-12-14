import { ConflictException, Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationQueryDto, type Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { CreateParticipantDto, UpdateParticipantDto } from './dto/participant.dto.js';
import { Participant } from './entities/participant.entity.js';

@Injectable()
export class ParticipantsService {
  constructor(
    @InjectRepository(Participant) private readonly repo: Repository<Participant>,
    private readonly i18n: I18nService,
  ) {}

  list(query: PaginationQueryDto): Promise<Paginated<Participant>> {
    const qb = this.repo.createQueryBuilder('p');
    applySearch(qb, query.search, ['p.participant_name', 'p.participant_id', 'p.participant_phone', 'p.participant_email']);
    return paginate(
      qb,
      query,
      {
        participantName: 'p.participant_name',
        participantId: 'p.participant_id',
        participantEmail: 'p.participant_email',
        createdAt: 'p.created_at',
      },
      { key: 'participantName', order: 'ASC' },
    );
  }

  async getOrFail(participantId: number): Promise<Participant> {
    const participant = await this.repo.findOne({ where: { participantId } });
    if (!participant) throw notFound(this.i18n, 'participant');
    return participant;
  }

  async create(dto: CreateParticipantDto): Promise<{ item: Participant; message: string }> {
    if (await this.repo.exists({ where: { participantId: dto.participantId } })) {
      throw new ConflictException(
        this.i18n.translate('errors.participantIdExists', { args: { id: dto.participantId } }),
        { errorCode: 'PARTICIPANT_ID_EXISTS' },
      );
    }
    const item = await this.repo.save(
      this.repo.create({
        participantId: dto.participantId,
        participantName: dto.participantName,
        participantPhone: dto.participantPhone ?? null,
        participantEmail: dto.participantEmail ?? null,
      }),
    );
    return { item, message: entityMessage(this.i18n, 'created', 'participant') };
  }

  async update(participantId: number, dto: UpdateParticipantDto): Promise<{ item: Participant; message: string }> {
    const participant = await this.getOrFail(participantId);
    participant.participantName = dto.participantName;
    participant.participantPhone = dto.participantPhone ?? null;
    participant.participantEmail = dto.participantEmail ?? null;
    const item = await this.repo.save(participant);
    return { item, message: entityMessage(this.i18n, 'updated', 'participant') };
  }

  async remove(participantId: number): Promise<{ message: string }> {
    const participant = await this.getOrFail(participantId);
    await this.repo.remove(participant);
    return { message: entityMessage(this.i18n, 'deleted', 'participant') };
  }

  count(): Promise<number> {
    return this.repo.count();
  }
}
