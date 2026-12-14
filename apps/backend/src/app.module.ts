import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import {
  AcceptLanguageLocaleResolver,
  I18nModule,
  I18nValidationPipe,
  JsonI18nLoader,
  QueryLocaleResolver,
} from '@nestjs/i18n';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { DomainEventsListener } from './common/listeners/domain-events.listener.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { SystemStatusGuard } from './common/guards/system-status.guard.js';
import { configurations } from './config/configuration.js';
import { envSchema } from './config/env.schema.js';
import { buildDataSourceOptions } from './database/data-source.js';
import { AiModule } from './modules/ai/ai.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UserLocaleResolver } from './modules/auth/user-locale.resolver.js';
import { BackupModule } from './modules/backup/backup.module.js';
import { ContactsModule } from './modules/contacts/contacts.module.js';
import { CoursesModule } from './modules/courses/courses.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { EvaluationsModule } from './modules/evaluations/evaluations.module.js';
import { LocationsModule } from './modules/locations/locations.module.js';
import { ParticipantsModule } from './modules/participants/participants.module.js';
import { ProfessorsModule } from './modules/professors/professors.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SystemModule } from './modules/system/system.module.js';
import { TrainingModule } from './modules/training/training.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: configurations,
      validationSchema: envSchema,
    }),
    TypeOrmModule.forRoot({ ...buildDataSourceOptions(), autoLoadEntities: true, retryAttempts: 10 }),
    I18nModule.forRoot({
      defaultLocale: 'en',
      supportedLocales: ['en', 'ar'],
      loader: new JsonI18nLoader({ path: join(import.meta.dirname, 'i18n') }),
      // Accept-Language first; falls back to the language saved on the user's profile.
      resolvers: [new QueryLocaleResolver('lang'), new AcceptLanguageLocaleResolver(), UserLocaleResolver],
      missingKey: 'fallback',
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('app.throttleTtlMs', 60_000),
            limit: config.get<number>('app.throttleLimit', 120),
          },
        ],
      }),
    }),
    EventEmitterModule.forRoot(),
    AuthModule,
    UsersModule,
    SystemModule,
    ProfessorsModule,
    CoursesModule,
    LocationsModule,
    ParticipantsModule,
    TrainingModule,
    EvaluationsModule,
    ContactsModule,
    DashboardModule,
    ReportsModule,
    BackupModule,
    AiModule,
  ],
  providers: [
    DomainEventsListener,
    {
      provide: APP_PIPE,
      useValue: new I18nValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Guard order matters: throttle -> authenticate -> maintenance mode -> roles.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: SystemStatusGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
