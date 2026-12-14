import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TokenStorageService } from '../services/token-storage.service';
import { TranslationService } from '../i18n/translation.service';
import { isAuthEndpoint } from './auth-endpoints';

/** Attaches the bearer token and the current UI language to every API request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(TokenStorageService);
  const i18n = inject(TranslationService);

  const headers: Record<string, string> = { 'Accept-Language': i18n.lang() };
  const token = tokens.accessToken;
  if (token && !isAuthEndpoint(req.url)) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return next(req.clone({ setHeaders: headers }));
};
