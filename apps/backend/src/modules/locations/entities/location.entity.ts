import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { TrainingSession } from '../../training/entities/training-session.entity.js';

/** Django `LocationTbl` (`Location_tbl`). */
@Entity('locations')
export class Location extends BaseEntity {
  @Column({ type: 'varchar', length: 50, nullable: true })
  locationName: string | null;

  @OneToMany(() => TrainingSession, (session) => session.location)
  trainingSessions: TrainingSession[];
}
