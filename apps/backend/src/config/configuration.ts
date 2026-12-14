import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

export const appConfig = registerAs('app', () => {
  const env = loadEnv();
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
    corsOrigins: env.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    defaultLanguage: env.DEFAULT_LANGUAGE,
    throttleTtlMs: env.THROTTLE_TTL_MS,
    throttleLimit: env.THROTTLE_LIMIT,
  };
});

export const databaseConfig = registerAs('database', () => {
  const env = loadEnv();
  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    name: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.DB_SSL,
    synchronize: env.DB_SYNCHRONIZE,
    logging: env.DB_LOGGING,
  };
});

export const jwtConfig = registerAs('jwt', () => {
  const env = loadEnv();
  return {
    accessSecret: env.JWT_ACCESS_SECRET,
    accessTtl: env.JWT_ACCESS_TTL,
    refreshSecret: env.JWT_REFRESH_SECRET,
    refreshTtlDays: env.JWT_REFRESH_TTL_DAYS,
  };
});

export const backupConfig = registerAs('backup', () => ({
  dir: loadEnv().BACKUP_DIR,
}));

export const aiConfig = registerAs('ai', () => {
  const env = loadEnv();
  return { host: env.OLLAMA_HOST, model: env.OLLAMA_MODEL };
});

export const pdfConfig = registerAs('pdf', () => {
  const env = loadEnv();
  return { fontPath: env.PDF_FONT_PATH, fontBoldPath: env.PDF_FONT_BOLD_PATH };
});

export const adminSeedConfig = registerAs('adminSeed', () => {
  const env = loadEnv();
  return { username: env.ADMIN_USERNAME, email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
});

export const configurations = [
  appConfig,
  databaseConfig,
  jwtConfig,
  backupConfig,
  aiConfig,
  pdfConfig,
  adminSeedConfig,
];
