import { CreateDateColumn, PrimaryColumn, UpdateDateColumn, type ValueTransformer } from 'typeorm';

/** The MySQL driver returns `bigint` as a string; all ids in this system fit safely in a JS number. */
export const bigintTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | number | null) => (value === null || value === undefined ? value : Number(value)),
};

/** Shared audit columns (`created_at`, `updated_at`). */
export abstract class TimestampedEntity {
  @CreateDateColumn({ type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt: Date;
}

/** Audit columns plus an auto-generated bigint `id`. */
export abstract class BaseEntity extends TimestampedEntity {
  @PrimaryColumn({ type: 'bigint', generated: 'increment', transformer: bigintTransformer })
  id: number;
}
