import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { Course } from '../../courses/entities/course.entity.js';
import { Evaluation } from '../../evaluations/entities/evaluation.entity.js';
import { Location } from '../../locations/entities/location.entity.js';
import { Professor } from '../../professors/entities/professor.entity.js';
import { TrainingParticipant } from './training-participant.entity.js';

/** Django `TrainTbl` (`Train_tbl`): a course taught by a professor at a location on a date. */
@Entity('training_sessions')
export class TrainingSession extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', generated: 'increment', transformer: bigintTransformer })
  trainId: number;

  @Index('idx_training_sessions_train_date')
  @Column({ type: 'date', nullable: true })
  trainDate: string | null;

  @Column({ type: 'boolean', nullable: true, default: true })
  isActive: boolean | null;

  @Index('idx_training_sessions_course_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  courseId: number | null;

  @ManyToOne(() => Course, (course) => course.trainingSessions, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'course_id' })
  course: Course | null;

  @Index('idx_training_sessions_professor_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  professorId: number | null;

  @ManyToOne(() => Professor, (professor) => professor.trainingSessions, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'professor_id' })
  professor: Professor | null;

  @Index('idx_training_sessions_location_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  locationId: number | null;

  @ManyToOne(() => Location, (location) => location.trainingSessions, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'location_id' })
  location: Location | null;

  @OneToMany(() => TrainingParticipant, (tp) => tp.train)
  participants: TrainingParticipant[];

  @OneToMany(() => Evaluation, (evaluation) => evaluation.train)
  evaluations: Evaluation[];
}
