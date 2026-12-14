import { Injectable, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs';
import type { PublicSystemStatus } from '../models/domain.models';
import { ApiService } from './api.service';

/** Tracks the public maintenance status so the shell can show the maintenance screen. */
@Injectable({ providedIn: 'root' })
export class SystemStatusService {
  private readonly api = inject(ApiService);
  readonly status = signal<PublicSystemStatus | null>(null);

  load(): Observable<PublicSystemStatus> {
    return this.api.get<PublicSystemStatus>('system/status').pipe(tap((s) => this.status.set(s)));
  }

  setClosed(message: string | null, closureEndDate: string | null): void {
    this.status.set({ isSystemOpen: false, closureMessage: message, closureEndDate, allowAdminAccess: true });
  }
}
