import { Column, Entity, Index, OneToMany, PrimaryColumn } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { Evaluation } from '../../evaluations/entities/evaluation.entity.js';
import { TrainingParticipant } from '../../training/entities/training-participant.entity.js';

/** Django `ParticipantTbl` (`Participant_tbl`). `participant_id` is the trainee's employee number (user-entered). */
@Entity('participants')
export class Participant extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', transformer: bigintTransformer })
  participantId: number;

  @Index('idx_participants_name')
  @Column({ type: 'varchar', length: 35 })
  participantName: string;

  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  participantPhone: number | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  participantEmail: string | null;

  @OneToMany(() => TrainingParticipant, (tp) => tp.participant)
  trainingSessions: TrainingParticipant[];

  @OneToMany(() => Evaluation, (evaluation) => evaluation.participant)
  evaluations: Evaluation[];
}
