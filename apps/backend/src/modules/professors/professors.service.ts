import { ConflictException, Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { PaginationQueryDto, type Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { CreateProfessorDto, UpdateProfessorDto } from './dto/professor.dto.js';
import { Professor } from './entities/professor.entity.js';

@Injectable()
export class ProfessorsService {
  constructor(
    @InjectRepository(Professor) private readonly repo: Repository<Professor>,
    private readonly i18n: I18nService,
  ) {}

  list(query: PaginationQueryDto): Promise<Paginated<Professor>> {
    const qb = this.repo.createQueryBuilder('p');
    applySearch(qb, query.search, ['p.prof_name', 'p.prof_id', 'p.prof_phone']);
    return paginate(
      qb,
      query,
      { profName: 'p.prof_name', profId: 'p.prof_id', profPhone: 'p.prof_phone', createdAt: 'p.created_at' },
      { key: 'profName', order: 'ASC' },
    );
  }

  /** Lightweight list for dropdowns. */
  options(): Promise<Professor[]> {
    return this.repo.find({ order: { profName: 'ASC' } });
  }

  async getOrFail(profId: number): Promise<Professor> {
    const professor = await this.repo.findOne({ where: { profId } });
    if (!professor) throw notFound(this.i18n, 'professor');
    return professor;
  }

  async create(dto: CreateProfessorDto): Promise<{ item: Professor; message: string }> {
    if (await this.repo.exists({ where: { profId: dto.profId } })) {
      throw new ConflictException(this.i18n.translate('errors.professorIdExists', { args: { id: dto.profId } }), {
        errorCode: 'PROFESSOR_ID_EXISTS',
      });
    }
    await this.assertNamePhoneUnique(dto.profName, dto.profPhone ?? null);
    const item = await this.repo.save(
      this.repo.create({ profId: dto.profId, profName: dto.profName, profPhone: dto.profPhone ?? null }),
    );
    return { item, message: entityMessage(this.i18n, 'created', 'professor') };
  }

  async update(profId: number, dto: UpdateProfessorDto): Promise<{ item: Professor; message: string }> {
    const professor = await this.getOrFail(profId);
    await this.assertNamePhoneUnique(dto.profName, dto.profPhone ?? null, profId);
    professor.profName = dto.profName;
    professor.profPhone = dto.profPhone ?? null;
    const item = await this.repo.save(professor);
    return { item, message: entityMessage(this.i18n, 'updated', 'professor') };
  }

  async remove(profId: number): Promise<{ message: string }> {
    const professor = await this.getOrFail(profId);
    await this.repo.remove(professor);
    return { message: entityMessage(this.i18n, 'deleted', 'professor') };
  }

  private async assertNamePhoneUnique(profName: string, profPhone: number | null, exceptId?: number): Promise<void> {
    const existing = await this.repo.findOne({
      where: {
        profName,
        profPhone: profPhone === null ? IsNull() : profPhone,
        ...(exceptId !== undefined ? { profId: Not(exceptId) } : {}),
      },
    });
    if (existing) {
      throw new ConflictException(
        this.i18n.translate('errors.professorNamePhoneExists', { args: { name: profName, id: existing.profId } }),
        { errorCode: 'PROFESSOR_NAME_PHONE_EXISTS' },
      );
    }
  }
}
