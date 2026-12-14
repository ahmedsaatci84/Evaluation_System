import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { SystemSettings } from '../../core/models/domain.models';
import { SystemSettingsService } from '../../core/services/domain.services';
import { SystemStatusService } from '../../core/services/system.service';
import { ToastService } from '../../core/services/toast.service';

/** ISO timestamp -> local 'YYYY-MM-DDTHH:mm' for <input type="datetime-local">. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <span class="stat-tile p-0"><span class="stat-icon navy"><i class="bi bi-sliders" aria-hidden="true"></i></span></span>
      <h1 class="page-title h4 mb-0">{{ 'settings.title' | t }}</h1>
    </div>

    @if (current(); as s) {
      <div class="status-banner app-card p-3 mb-3 d-flex flex-wrap align-items-center gap-3" [class.closed]="!s.isSystemOpen">
        <i class="bi fs-3" [class.bi-unlock-fill]="s.isSystemOpen" [class.bi-lock-fill]="!s.isSystemOpen"></i>
        <div class="flex-grow-1">
          <div class="fw-bold">{{ (s.isSystemOpen ? 'dashboard.systemOpen' : 'dashboard.systemClosed') | t }}</div>
          @if (!s.isSystemOpen && s.closureStartDate) {
            <small>{{ 'settings.closedSince' | t }} {{ s.closureStartDate | date: 'yyyy-MM-dd HH:mm' }}</small>
          }
        </div>
        <small class="opacity-75">
          {{ 'settings.lastUpdated' | t }}: {{ s.updatedAt | date: 'yyyy-MM-dd HH:mm' }}
          @if (s.updatedBy?.username) {
            {{ 'settings.by' | t }} {{ s.updatedBy?.username }}
          }
        </small>
      </div>
    }

    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="form-section-title">{{ 'settings.systemStatus' | t }}</div>
      <div class="form-check form-switch mb-4">
        <input class="form-check-input" type="checkbox" role="switch" id="isOpen" formControlName="isSystemOpen" />
        <label class="form-check-label fw-semibold" for="isOpen">{{ 'settings.keepOpen' | t }}</label>
      </div>

      <div class="mb-3">
        <label class="form-label">{{ 'settings.closureMessage' | t }}</label>
        <textarea class="form-control" rows="3" formControlName="closureMessage" maxlength="2000"></textarea>
        <small class="text-app-muted">{{ 'settings.closureMessageHint' | t }}</small>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <label class="form-label">{{ 'settings.expectedEnd' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
          <input type="datetime-local" class="form-control" formControlName="closureEndDate" />
        </div>
      </div>

      <div class="form-check mb-4">
        <input class="form-check-input" type="checkbox" id="allowAdmin" formControlName="allowAdminAccess" />
        <label class="form-check-label" for="allowAdmin">{{ 'settings.allowAdmin' | t }}</label>
      </div>

      <button type="submit" class="btn btn-app-primary" [disabled]="saving() || !current()">
        @if (saving()) {
          <span class="spinner-border spinner-border-sm me-1"></span>
        }
        {{ 'settings.saveSettings' | t }}
      </button>
    </form>
  `,
  styles: [
    `
      .status-banner {
        background: color-mix(in srgb, var(--palette-sky) 18%, var(--app-surface));
        border-color: color-mix(in srgb, var(--palette-sky) 45%, transparent);
      }
      .status-banner.closed {
        background: color-mix(in srgb, var(--palette-amber) 14%, var(--app-surface));
        border-color: color-mix(in srgb, var(--palette-amber) 45%, transparent);
      }
    `,
  ],
})
export class SystemSettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(SystemSettingsService);
  private readonly systemStatus = inject(SystemStatusService);
  private readonly toast = inject(ToastService);

  readonly current = signal<SystemSettings | null>(null);
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    isSystemOpen: [true],
    closureMessage: ['', Validators.maxLength(2000)],
    closureEndDate: [''],
    allowAdminAccess: [true],
  });

  ngOnInit(): void {
    this.service.get().subscribe((s) => this.apply(s));
  }

  submit(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.service
      .update({
        isSystemOpen: v.isSystemOpen,
        closureMessage: v.closureMessage.trim() || null,
        closureEndDate: v.closureEndDate ? new Date(v.closureEndDate).toISOString() : null,
        allowAdminAccess: v.allowAdminAccess,
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.toast.success(res.message);
          this.apply(res.settings);
          this.systemStatus.load().subscribe();
        },
        error: () => this.saving.set(false),
      });
  }

  private apply(s: SystemSettings): void {
    this.current.set(s);
    this.form.patchValue({
      isSystemOpen: s.isSystemOpen,
      closureMessage: s.closureMessage ?? '',
      closureEndDate: toLocalInput(s.closureEndDate),
      allowAdminAccess: s.allowAdminAccess,
    });
  }
}
