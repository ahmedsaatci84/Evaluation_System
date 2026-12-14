/**
 * Creates the first administrator when no active admin exists.
 * Usage: `npm run seed:admin` (reads ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD).
 * Replaces Django's `createsuperuser`.
 */
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { randomBytes } from 'node:crypto';
import { AppModule } from '../app.module.js';
import { UserRole } from '../common/enums/role.enum.js';
import { UsersService } from '../modules/users/users.service.js';

const logger = new Logger('SeedAdmin');

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
try {
  const users = app.get(UsersService);
  const config = app.get(ConfigService);
  if ((await users.countActiveAdmins()) > 0) {
    logger.warn('An active administrator already exists; nothing to do.');
  } else {
    const username = config.get<string>('adminSeed.username', 'admin');
    const email = config.get<string>('adminSeed.email', 'admin@example.com');
    const password = config.get<string | undefined>('adminSeed.password') || randomBytes(9).toString('base64url');
    const user = await users.create({ username, email, password, firstName: 'System', lastName: 'Administrator' }, UserRole.Admin);
    logger.log(`Administrator created: username="${user.username}" password="${password}"`);
    if (!config.get('adminSeed.password')) {
      logger.warn('ADMIN_PASSWORD was not set; the generated password above is shown only once.');
    }
  }
} finally {
  await app.close();
}
