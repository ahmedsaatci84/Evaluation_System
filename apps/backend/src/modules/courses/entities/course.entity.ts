import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { Professor } from '../../professors/entities/professor.entity.js';
import { TrainingSession } from '../../training/entities/training-session.entity.js';

/** Django `CourseTbl` (`Course_tbl`). `CourseID` (free-text code) is renamed `course_code`. */
@Entity('courses')
export class Course extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', generated: 'increment', transformer: bigintTransformer })
  cid: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  courseCode: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  courseName: string | null;

  @Index('idx_courses_prof_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  profId: number | null;

  /** Django used `DO_NOTHING`; the database FK had no cascade, so RESTRICT is the faithful mapping. */
  @ManyToOne(() => Professor, (professor) => professor.courses, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'prof_id' })
  prof: Professor | null;

  @OneToMany(() => TrainingSession, (session) => session.course)
  trainingSessions: TrainingSession[];
}
