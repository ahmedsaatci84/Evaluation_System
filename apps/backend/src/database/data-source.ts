import { DataSource, type DataSourceOptions } from 'typeorm';
import { loadEnv } from '../config/env.schema.js';
import { SnakeNamingStrategy } from './snake-naming.strategy.js';
import { entities } from './entities.js';
import { migrations } from './migrations/index.js';

// Load a local .env when run from the TypeORM CLI (Nest's ConfigModule does this for the app).
try {
  process.loadEnvFile?.();
} catch {
  /* no .env file present: rely on the real environment */
}

export function buildDataSourceOptions(): DataSourceOptions {
  const env = loadEnv();
  return {
    type: 'mysql',
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined,
    // utf8mb4 for Arabic text. DATETIME values use the API's local time zone, which must match the
    // MySQL server's (both are UTC in Docker) so CURRENT_TIMESTAMP defaults line up with JS dates.
    charset: 'utf8mb4_unicode_ci',
    timezone: 'local',
    extra: { allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL },
    // Migrations own the schema. `DB_SYNCHRONIZE=true` is for throw-away local databases only.
    synchronize: env.DB_SYNCHRONIZE && env.NODE_ENV !== 'production',
    logging: env.DB_LOGGING,
    namingStrategy: new SnakeNamingStrategy(),
    entities,
    migrations,
    migrationsTableName: 'typeorm_migrations',
  };
}

/**
 * DataSource used by the TypeORM CLI (`npm run typeorm -- migration:run`).
 * The CLI requires exactly one exported DataSource instance, so it is only the default export.
 */
export default new DataSource(buildDataSourceOptions());
