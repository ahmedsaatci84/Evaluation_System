import { Expose } from 'class-transformer';
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity, bigintTransformer } from '../../../common/entities/base.entity.js';
import { average2 } from '../../../common/utils/number.utils.js';
import { Participant } from '../../participants/entities/participant.entity.js';
import { TrainingSession } from '../../training/entities/training-session.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { QUESTION_KEYS } from '../evaluation-questions.js';

/** Django `EvaluationTab` (`Evaluation_TAB`): 15 ratings (1-10) + notes per participant per training session. */
@Entity('evaluations')
@Unique('uq_evaluations_participant_train', ['participantId', 'trainId'])
@Check('chk_evaluations_ev_q_1', 'ev_q_1 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_2', 'ev_q_2 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_3', 'ev_q_3 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_4', 'ev_q_4 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_5', 'ev_q_5 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_6', 'ev_q_6 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_7', 'ev_q_7 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_8', 'ev_q_8 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_9', 'ev_q_9 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_10', 'ev_q_10 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_11', 'ev_q_11 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_12', 'ev_q_12 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_13', 'ev_q_13 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_14', 'ev_q_14 BETWEEN 1 AND 10')
@Check('chk_evaluations_ev_q_15', 'ev_q_15 BETWEEN 1 AND 10')
export class Evaluation extends BaseEntity {
  @Column({ name: 'ev_q_1', type: 'integer', nullable: true }) evQ1: number | null;
  @Column({ name: 'ev_q_2', type: 'integer', nullable: true }) evQ2: number | null;
  @Column({ name: 'ev_q_3', type: 'integer', nullable: true }) evQ3: number | null;
  @Column({ name: 'ev_q_4', type: 'integer', nullable: true }) evQ4: number | null;
  @Column({ name: 'ev_q_5', type: 'integer', nullable: true }) evQ5: number | null;
  @Column({ name: 'ev_q_6', type: 'integer', nullable: true }) evQ6: number | null;
  @Column({ name: 'ev_q_7', type: 'integer', nullable: true }) evQ7: number | null;
  @Column({ name: 'ev_q_8', type: 'integer', nullable: true }) evQ8: number | null;
  @Column({ name: 'ev_q_9', type: 'integer', nullable: true }) evQ9: number | null;
  @Column({ name: 'ev_q_10', type: 'integer', nullable: true }) evQ10: number | null;
  @Column({ name: 'ev_q_11', type: 'integer', nullable: true }) evQ11: number | null;
  @Column({ name: 'ev_q_12', type: 'integer', nullable: true }) evQ12: number | null;
  @Column({ name: 'ev_q_13', type: 'integer', nullable: true }) evQ13: number | null;
  @Column({ name: 'ev_q_14', type: 'integer', nullable: true }) evQ14: number | null;
  @Column({ name: 'ev_q_15', type: 'integer', nullable: true }) evQ15: number | null;

  @Column({ type: 'text', nullable: true })
  evQNotes: string | null;

  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  participantId: number | null;

  @ManyToOne(() => Participant, (participant) => participant.evaluations, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'participant_id' })
  participant: Participant | null;

  @Index('idx_evaluations_train_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  trainId: number | null;

  @ManyToOne(() => TrainingSession, (session) => session.evaluations, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'train_id' })
  train: TrainingSession | null;

  @Index('idx_evaluations_created_by_id')
  @Column({ type: 'bigint', nullable: true, transformer: bigintTransformer })
  createdById: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  /** All 15 values in order (null where unanswered). */
  get values(): Array<number | null> {
    return QUESTION_KEYS.map((key) => this[key]);
  }

  /** Django `get_q_average()`: mean of the answered questions, or null. */
  @Expose()
  get average(): number | null {
    const answered = this.values.filter((v): v is number => v !== null && v !== undefined);
    return answered.length === 0 ? null : average2(answered);
  }
}
