import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import type { AuthResult, LoginRequest, RegisterRequest, User, UserRole } from '../models/auth.models';
import type { MessageResult } from '../models/common.models';
import { ApiService } from './api.service';
import { TokenStorageService } from './token-storage.service';

/** Holds the current user as a signal; owns login/register/refresh/logout and token storage. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly tokens = inject(TokenStorageService);

  private readonly _user = signal<User | null>(null);
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly role = computed<UserRole | null>(() => this._user()?.role ?? null);
  readonly permissions = computed(() => this._user()?.permissions ?? null);

  get hasToken(): boolean {
    return !!this.tokens.accessToken;
  }

  login(body: LoginRequest): Observable<AuthResult> {
    return this.api.post<AuthResult>('auth/login', body).pipe(tap((res) => this.store(res)));
  }

  register(body: RegisterRequest): Observable<AuthResult> {
    return this.api.post<AuthResult>('auth/register', body).pipe(tap((res) => this.store(res)));
  }

  /** Loads the current user from the access token (called on app start). */
  loadProfile(): Observable<User> {
    return this.api.get<User>('auth/me').pipe(tap((user) => this._user.set(user)));
  }

  refresh(): Observable<AuthResult> {
    const refreshToken = this.tokens.refreshToken;
    return this.api.post<AuthResult>('auth/refresh', { refreshToken }).pipe(tap((res) => this.store(res)));
  }

  logout(): Observable<MessageResult> {
    const refreshToken = this.tokens.refreshToken;
    this.tokens.clear();
    this._user.set(null);
    return this.api.post<MessageResult>('auth/logout', { refreshToken });
  }

  /** Local-only sign-out (used by the error interceptor when refresh fails). */
  clearSession(): void {
    this.tokens.clear();
    this._user.set(null);
  }

  updateProfile(body: { firstName?: string; lastName?: string; phone?: string | null; language?: string }): Observable<{ user: User; message: string }> {
    return this.api.patch<{ user: User; message: string }>('auth/me', body);
  }

  changePassword(body: { currentPassword: string; newPassword: string; newPasswordConfirm: string }): Observable<MessageResult> {
    return this.api.patch<MessageResult>('auth/me/password', body);
  }

  setUser(user: User): void {
    this._user.set(user);
  }

  is(...roles: UserRole[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  private store(res: AuthResult): void {
    this.tokens.setTokens(res.accessToken, res.refreshToken);
    this._user.set(res.user);
  }
}
