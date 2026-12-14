import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, Unique, type Relation } from 'typeorm';
import { TimestampedEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { Participant } from '../../participants/entities/participant.entity.js';
import { TrainingSession } from './training-session.entity.js';

/** Django `TrainParticipantTbl` (`Train_Participant_tbl`, column typo `Train_Paticipant_id` fixed). */
@Entity('training_participants')
@Unique('uq_training_participants_train_participant', ['trainId', 'participantId'])
export class TrainingParticipant extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', generated: 'increment', transformer: bigintTransformer })
  trainParticipantId: number;

  @Column({ type: 'date', nullable: true })
  evaluationDate: string | null;

  @Column({ type: 'boolean', nullable: true, default: true })
  isActive: boolean | null;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  trainId: number;

  @ManyToOne(() => TrainingSession, (session) => session.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'train_id' })
  train: Relation<TrainingSession>;

  @Index('idx_training_participants_participant_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  participantId: number | null;

  @ManyToOne(() => Participant, (participant) => participant.trainingSessions, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'participant_id' })
  participant: Participant | null;
}
