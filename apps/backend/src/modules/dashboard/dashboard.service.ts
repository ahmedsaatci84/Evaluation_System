import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/role.enum.js';
import { average2, round2 } from '../../common/utils/number.utils.js';
import { ContactsService } from '../contacts/contacts.service.js';
import { Course } from '../courses/entities/course.entity.js';
import { Evaluation } from '../evaluations/entities/evaluation.entity.js';
import { QUESTION_COUNT, questionAverageSelects } from '../evaluations/evaluation-questions.js';
import { Location } from '../locations/entities/location.entity.js';
import { Participant } from '../participants/entities/participant.entity.js';
import { Professor } from '../professors/entities/professor.entity.js';
import { SystemService } from '../system/system.service.js';
import { UsersService } from '../users/users.service.js';

export interface QuestionAverage {
  key: string;
  number: number;
  average: number;
}

export interface HomeStats {
  totalEvaluations: number;
  totalProfessors: number;
  totalCourses: number;
  totalParticipants: number;
  totalLocations: number;
  totalContacts: number;
  unreadContacts: number;
  recentEvaluations: number;
  overallAverage: number;
  questionAverages: QuestionAverage[];
  topCourses: Array<{ cid: number; courseName: string | null; courseCode: string | null; evaluationCount: number }>;
  recentEvals: Evaluation[];
  recentContacts: Awaited<ReturnType<ContactsService['recent']>>;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Evaluation) private readonly evaluations: Repository<Evaluation>,
    @InjectRepository(Professor) private readonly professors: Repository<Professor>,
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    @InjectRepository(Participant) private readonly participants: Repository<Participant>,
    @InjectRepository(Location) private readonly locations: Repository<Location>,
    private readonly contacts: ContactsService,
    private readonly users: UsersService,
    private readonly system: SystemService,
  ) {}

  /** Port of the Django `index` view statistics. */
  async home(): Promise<HomeStats> {
    const [
      totalEvaluations,
      totalProfessors,
      totalCourses,
      totalParticipants,
      totalLocations,
      totalContacts,
      unreadContacts,
      recentEvaluations,
      questionAverages,
      topCourses,
      recentEvals,
      recentContacts,
    ] = await Promise.all([
      this.evaluations.count(),
      this.professors.count(),
      this.courses.count(),
      this.participants.count(),
      this.locations.count(),
      this.contacts.count(),
      this.contacts.unreadCount(),
      this.countRecentEvaluations(30),
      this.questionAverages(),
      this.topCourses(5),
      this.evaluations.find({
        relations: { participant: true, train: { course: true, professor: true } },
        order: { id: 'DESC' },
        take: 5,
      }),
      this.contacts.recent(5),
    ]);

    const overallAverage = average2(questionAverages.map((q) => q.average));

    return {
      totalEvaluations,
      totalProfessors,
      totalCourses,
      totalParticipants,
      totalLocations,
      totalContacts,
      unreadContacts,
      recentEvaluations,
      overallAverage,
      questionAverages,
      topCourses,
      recentEvals,
      recentContacts,
    };
  }

  /** Port of the Django `user_dashboard` view. */
  async me(user: AuthenticatedUser) {
    const profile = await this.users.getOrFail(user.id);
    if (user.role !== UserRole.Admin) {
      return { user: profile };
    }
    const [totalUsers, totalEvaluations, unreadContacts, systemSettings] = await Promise.all([
      this.users.count(),
      this.evaluations.count(),
      this.contacts.unreadCount(),
      this.system.getSettings(),
    ]);
    return { user: profile, admin: { totalUsers, totalEvaluations, unreadContacts, systemSettings } };
  }

  /** Evaluations whose training session date is within the last `days` days. */
  countRecentEvaluations(days: number): Promise<number> {
    return this.evaluations
      .createQueryBuilder('e')
      .innerJoin('e.train', 't')
      .where(`t.train_date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)`, { days })
      .getCount();
  }

  async questionAverages(): Promise<QuestionAverage[]> {
    const row = await this.evaluations
      .createQueryBuilder('e')
      .select(questionAverageSelects('e'))
      .getRawOne<Record<string, string | null>>();
    return Array.from({ length: QUESTION_COUNT }, (_, i) => {
      const value = row?.[`q${i + 1}`];
      return { key: `evQ${i + 1}`, number: i + 1, average: value ? round2(Number(value)) : 0 };
    });
  }

  async topCourses(limit: number) {
    const rows = await this.courses
      .createQueryBuilder('c')
      .leftJoin('c.trainingSessions', 't')
      .leftJoin('t.evaluations', 'e')
      .select(['c.cid AS cid', 'c.course_name AS courseName', 'c.course_code AS courseCode', 'COUNT(e.id) AS evaluationCount'])
      .groupBy('c.cid')
      .orderBy('evaluationCount', 'DESC')
      .addOrderBy('c.cid', 'ASC')
      .limit(limit)
      .getRawMany<{ cid: string; courseName: string | null; courseCode: string | null; evaluationCount: string }>();
    return rows.map((r) => ({
      cid: Number(r.cid),
      courseName: r.courseName,
      courseCode: r.courseCode,
      evaluationCount: Number(r.evaluationCount),
    }));
  }
}
