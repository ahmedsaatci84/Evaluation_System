import { ClassSerializerInterceptor, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  const apiPrefix = config.get<string>('app.apiPrefix', 'api');
  const corsOrigins = config.get<string[]>('app.corsOrigins', []);
  const port = config.get<number>('app.port', 3000);

  // Trust X-Forwarded-For from local and private-network proxies (the nginx container in
  // docker-compose), so rate limiting and logs see the real client IP instead of nginx's.
  app.set('trust proxy', ['loopback', 'uniquelocal']);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
    exposedHeaders: ['Content-Disposition', 'Content-Language'],
  });
  app.setGlobalPrefix(apiPrefix);
  app.useGlobalInterceptors(new LoggingInterceptor(), new ClassSerializerInterceptor(app.get(Reflector)));
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Evaluation System API')
    .setDescription('REST API for the training evaluation system (NestJS + TypeORM + MySQL).')
    .setVersion('2.0.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .addGlobalParameters({
      name: 'Accept-Language',
      in: 'header',
      required: false,
      schema: { type: 'string', enum: ['en', 'ar'] },
    })
    .build();
  SwaggerModule.setup(`${apiPrefix}/docs`, app, () => SwaggerModule.createDocument(app, swaggerConfig), {
    jsonDocumentUrl: `${apiPrefix}/docs-json`,
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(port);
  logger.log(`API listening on http://localhost:${port}/${apiPrefix} (docs: /${apiPrefix}/docs)`);
}

await bootstrap();
