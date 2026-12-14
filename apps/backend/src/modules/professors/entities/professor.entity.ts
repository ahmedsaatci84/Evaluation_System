import { Column, Entity, Index, OneToMany, PrimaryColumn } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { Course } from '../../courses/entities/course.entity.js';
import { TrainingSession } from '../../training/entities/training-session.entity.js';

/** Django `ProfessorTbl` (`Professor_tbl`). `prof_id` is a user-entered business key, not a sequence. */
@Entity('professors')
@Index('uq_professors_name_phone', ['profName', 'profPhone'], { unique: true })
export class Professor extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', transformer: bigintTransformer })
  profId: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  profName: string | null;

  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  profPhone: number | null;

  @OneToMany(() => Course, (course) => course.prof)
  courses: Course[];

  @OneToMany(() => TrainingSession, (session) => session.professor)
  trainingSessions: TrainingSession[];
}
