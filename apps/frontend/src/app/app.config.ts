import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';
import { SystemStatusService } from './core/services/system.service';

/**
 * On startup: load the public system status, and if an access token exists, resolve the
 * current user so guards and the shell have it before the first route renders.
 */
function initializeApp() {
  const auth = inject(AuthService);
  const system = inject(SystemStatusService);
  return system.load().pipe(
    catchError(() => of(null)),
    switchMap(() => {
      if (!auth.hasToken) return of(null);
      return auth.loadProfile().pipe(catchError(() => (auth.clearSession(), of(null))));
    }),
  );
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideAppInitializer(() => initializeApp()),
  ],
};
