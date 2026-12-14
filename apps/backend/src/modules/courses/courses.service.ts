import { Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationQueryDto, type Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { ProfessorsService } from '../professors/professors.service.js';
import { CreateCourseDto, UpdateCourseDto } from './dto/course.dto.js';
import { Course } from './entities/course.entity.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private readonly repo: Repository<Course>,
    private readonly professors: ProfessorsService,
    private readonly i18n: I18nService,
  ) {}

  list(query: PaginationQueryDto): Promise<Paginated<Course>> {
    const qb = this.repo.createQueryBuilder('c').leftJoinAndSelect('c.prof', 'prof');
    applySearch(qb, query.search, ['c.course_name', 'c.course_code', 'prof.prof_name', 'c.cid']);
    return paginate(
      qb,
      query,
      {
        courseName: 'c.course_name',
        courseCode: 'c.course_code',
        cid: 'c.cid',
        professor: 'prof.prof_name',
        createdAt: 'c.created_at',
      },
      { key: 'courseName', order: 'ASC' },
    );
  }

  options(): Promise<Course[]> {
    return this.repo.find({ relations: { prof: true }, order: { courseName: 'ASC' } });
  }

  async getOrFail(cid: number): Promise<Course> {
    const course = await this.repo.findOne({ where: { cid }, relations: { prof: true } });
    if (!course) throw notFound(this.i18n, 'course');
    return course;
  }

  async create(dto: CreateCourseDto): Promise<{ item: Course; message: string }> {
    if (dto.profId) await this.professors.getOrFail(dto.profId);
    const saved = await this.repo.save(
      this.repo.create({ courseCode: dto.courseCode || null, courseName: dto.courseName, profId: dto.profId ?? null }),
    );
    return {
      item: await this.getOrFail(saved.cid),
      message: entityMessage(this.i18n, 'created', 'course'),
    };
  }

  async update(cid: number, dto: UpdateCourseDto): Promise<{ item: Course; message: string }> {
    const course = await this.getOrFail(cid);
    if (dto.profId) await this.professors.getOrFail(dto.profId);
    course.courseCode = dto.courseCode || null;
    course.courseName = dto.courseName;
    course.profId = dto.profId ?? null;
    await this.repo.save(course);
    return {
      item: await this.getOrFail(cid),
      message: entityMessage(this.i18n, 'updated', 'course'),
    };
  }

  async remove(cid: number): Promise<{ message: string }> {
    const course = await this.getOrFail(cid);
    await this.repo.remove(course);
    return { message: entityMessage(this.i18n, 'deleted', 'course') };
  }

  count(): Promise<number> {
    return this.repo.count();
  }
}
