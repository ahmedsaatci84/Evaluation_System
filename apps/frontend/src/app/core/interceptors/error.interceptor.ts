import { HttpErrorResponse, type HttpEvent, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, filter, switchMap, take, throwError } from 'rxjs';
import type { ApiError } from '../models/common.models';
import { AuthService } from '../services/auth.service';
import { SystemStatusService } from '../services/system.service';
import { ToastService } from '../services/toast.service';
import { TokenStorageService } from '../services/token-storage.service';
import { TranslationService } from '../i18n/translation.service';
import { isAuthEndpoint } from './auth-endpoints';

// Shared across requests so parallel 401s trigger a single refresh.
let refreshing = false;
const refreshed$ = new BehaviorSubject<boolean | null>(null);

/**
 * Central error handling: refresh-and-retry on 401, redirect to the maintenance page on
 * SYSTEM_CLOSED (503), and toast everything else. Message text comes from the API
 * (already localized via Accept-Language), with local fallbacks.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const tokens = inject(TokenStorageService);
  const router = inject(Router);
  const toast = inject(ToastService);
  const system = inject(SystemStatusService);
  const i18n = inject(TranslationService);

  const firstMessage = (err: ApiError | undefined): string => {
    const msg = err?.message;
    if (Array.isArray(msg)) return msg[0] ?? i18n.translate('error.generic');
    return msg ?? i18n.translate('error.generic');
  };

  const isAuthRequest = isAuthEndpoint(req.url);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const body = error.error as ApiError | undefined;

      if (error.status === 0) {
        toast.error(i18n.translate('error.network'));
        return throwError(() => error);
      }

      if (error.status === 503 && body?.errorCode === 'SYSTEM_CLOSED') {
        system.setClosed(firstMessage(body), body.closureEndDate ?? null);
        router.navigate(['/maintenance']);
        return throwError(() => error);
      }

      if (error.status === 401 && !isAuthRequest && tokens.refreshToken) {
        return handle401(req, next, auth, tokens, router, toast, i18n);
      }

      if (error.status === 401) {
        if (!isAuthRequest) {
          auth.clearSession();
          router.navigate(['/login']);
        }
        toast.error(firstMessage(body) || i18n.translate('error.sessionExpired'));
        return throwError(() => error);
      }

      if (error.status !== 404) {
        toast.error(firstMessage(body));
      }
      return throwError(() => error);
    }),
  );
};

function handle401(
  req: Parameters<HttpInterceptorFn>[0],
  next: Parameters<HttpInterceptorFn>[1],
  auth: AuthService,
  tokens: TokenStorageService,
  router: Router,
  toast: ToastService,
  i18n: TranslationService,
): Observable<HttpEvent<unknown>> {
  const retry = () => next(req.clone({ setHeaders: { Authorization: `Bearer ${tokens.accessToken}` } }));

  if (refreshing) {
    return refreshed$.pipe(
      filter((v) => v !== null),
      take(1),
      switchMap((ok) => (ok ? retry() : throwError(() => new Error('refresh failed')))),
    );
  }

  refreshing = true;
  refreshed$.next(null);
  return auth.refresh().pipe(
    switchMap(() => {
      refreshing = false;
      refreshed$.next(true);
      return retry();
    }),
    catchError((err) => {
      refreshing = false;
      refreshed$.next(false);
      auth.clearSession();
      toast.error(i18n.translate('error.sessionExpired'));
      router.navigate(['/login']);
      return throwError(() => err);
    }),
  );
}
