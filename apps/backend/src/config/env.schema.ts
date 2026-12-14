import { z } from 'zod';

const bool = z.preprocess((value) => {
  if (typeof value === 'string') {
    return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
  }
  return value;
}, z.boolean());

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_PREFIX: z.string().default('api'),
  CORS_ORIGINS: z.string().default('http://localhost:4200'),
  DEFAULT_LANGUAGE: z.enum(['en', 'ar']).default('en'),

  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().default('evaluation_db'),
  DB_USER: z.string().default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_SSL: bool.default(false),
  // MySQL 8's caching_sha2_password needs TLS or the server's RSA key for the first login of a user.
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: bool.default(true),
  DB_SYNCHRONIZE: bool.default(false),
  DB_LOGGING: bool.default(false),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(14),

  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),

  BACKUP_DIR: z.string().default('./backups'),

  OLLAMA_HOST: z.string().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('llama3.2'),

  PDF_FONT_PATH: z.string().optional(),
  PDF_FONT_BOLD_PATH: z.string().optional(),

  ADMIN_USERNAME: z.string().default('admin'),
  ADMIN_EMAIL: z.string().default('admin@example.com'),
  ADMIN_PASSWORD: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Parse and cache `process.env` once; throws a readable error on invalid configuration. */
export function loadEnv(): Env {
  if (!cached) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('\n  ');
      throw new Error(`Invalid environment configuration:\n  ${details}`);
    }
    cached = parsed.data;
  }
  return cached;
}
