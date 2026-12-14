import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { pickLocale } from '../utils/locale.utils.js';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  errorCode?: string;
  errors?: unknown;
  path: string;
  timestamp: string;
  [key: string]: unknown;
}

/** Normalises every error to one JSON shape and translates database/unknown errors. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly i18n: I18nService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const locale = pickLocale(request.headers['accept-language']);

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Partial<ErrorBody> = {};

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse();
      body = typeof payload === 'string' ? { message: payload } : { ...(payload as object) };
    } else if (exception instanceof QueryFailedError) {
      // MySQL error numbers: 1062 duplicate key, 1451/1452 foreign key, 3819 check constraint.
      const errno = (exception as QueryFailedError & { driverError?: { errno?: number } }).driverError?.errno;
      if (errno === 1062) {
        status = HttpStatus.CONFLICT;
        body = { message: this.t('errors.uniqueViolation', locale), errorCode: 'UNIQUE_VIOLATION' };
      } else if (errno === 1451 || errno === 1452) {
        status = HttpStatus.CONFLICT;
        body = { message: this.t('errors.foreignKeyViolation', locale), errorCode: 'FOREIGN_KEY_VIOLATION' };
      } else if (errno === 3819) {
        status = HttpStatus.BAD_REQUEST;
        body = { message: this.t('errors.checkViolation', locale), errorCode: 'CHECK_VIOLATION' };
      } else {
        this.logger.error(`Database error on ${request.method} ${request.url}: ${exception.message}`);
        body = { message: this.t('errors.internal', locale), errorCode: 'INTERNAL_ERROR' };
      }
    } else {
      const err = exception as Error;
      this.logger.error(`Unhandled error on ${request.method} ${request.url}: ${err?.message}`, err?.stack);
      body = { message: this.t('errors.internal', locale), errorCode: 'INTERNAL_ERROR' };
    }

    const result: ErrorBody = {
      ...body,
      statusCode: status,
      message: body.message ?? this.t('errors.internal', locale),
      path: request.url,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(result);
  }

  private t(key: string, locale: string): string {
    try {
      return String(this.i18n.translate(key, { locale }));
    } catch {
      return key;
    }
  }
}
