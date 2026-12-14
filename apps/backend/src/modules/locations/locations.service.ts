import { Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationQueryDto, type Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { CreateLocationDto, UpdateLocationDto } from './dto/location.dto.js';
import { Location } from './entities/location.entity.js';

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(Location) private readonly repo: Repository<Location>,
    private readonly i18n: I18nService,
  ) {}

  list(query: PaginationQueryDto): Promise<Paginated<Location>> {
    const qb = this.repo.createQueryBuilder('l');
    applySearch(qb, query.search, ['l.location_name', 'l.id']);
    return paginate(
      qb,
      query,
      { locationName: 'l.location_name', id: 'l.id', createdAt: 'l.created_at' },
      { key: 'locationName', order: 'ASC' },
    );
  }

  options(): Promise<Location[]> {
    return this.repo.find({ order: { locationName: 'ASC' } });
  }

  async getOrFail(id: number): Promise<Location> {
    const location = await this.repo.findOne({ where: { id } });
    if (!location) throw notFound(this.i18n, 'location');
    return location;
  }

  async create(dto: CreateLocationDto): Promise<{ item: Location; message: string }> {
    const item = await this.repo.save(this.repo.create({ locationName: dto.locationName }));
    return { item, message: entityMessage(this.i18n, 'created', 'location') };
  }

  async update(id: number, dto: UpdateLocationDto): Promise<{ item: Location; message: string }> {
    const location = await this.getOrFail(id);
    location.locationName = dto.locationName;
    const item = await this.repo.save(location);
    return { item, message: entityMessage(this.i18n, 'updated', 'location') };
  }

  async remove(id: number): Promise<{ message: string }> {
    const location = await this.getOrFail(id);
    await this.repo.remove(location);
    return { message: entityMessage(this.i18n, 'deleted', 'location') };
  }

  count(): Promise<number> {
    return this.repo.count();
  }
}
