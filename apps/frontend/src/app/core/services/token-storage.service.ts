import { Injectable } from '@angular/core';

const ACCESS = 'eval.accessToken';
const REFRESH = 'eval.refreshToken';

/** Wraps localStorage so a blocked/private store never throws. */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  get accessToken(): string | null {
    return this.read(ACCESS);
  }

  get refreshToken(): string | null {
    return this.read(REFRESH);
  }

  setTokens(access: string, refresh: string): void {
    this.write(ACCESS, access);
    this.write(REFRESH, refresh);
  }

  clear(): void {
    this.remove(ACCESS);
    this.remove(REFRESH);
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  }

  private remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  }
}
