import { type CallHandler, type ExecutionContext, Injectable, Logger, type NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { type Observable, tap } from 'rxjs';

/** One log line per request: method, path, status and duration. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { user?: { username?: string } }>();
    const started = Date.now();

    return next.handle().pipe(
      tap({
        next: () => this.log(request, http.getResponse<Response>().statusCode, started),
        error: (error: { status?: number }) => this.log(request, error?.status ?? 500, started),
      }),
    );
  }

  private log(request: Request & { user?: { username?: string } }, status: number, started: number): void {
    const user = request.user?.username ? ` user=${request.user.username}` : '';
    this.logger.log(`${request.method} ${request.originalUrl} ${status} ${Date.now() - started}ms${user}`);
  }
}
