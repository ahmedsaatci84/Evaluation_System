import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import type { Language } from '../../core/models/common.models';
import type { SystemSettings } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService, SystemSettingsService } from '../../core/services/domain.services';
import { SystemStatusService } from '../../core/services/system.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { ROLE_KEYS, initialsOf } from '../../shared/utils/labels';

function matchNewPasswords(group: AbstractControl): ValidationErrors | null {
  const a = group.get('newPassword')?.value;
  const b = group.get('newPasswordConfirm')?.value;
  return a && b && a !== b ? { mismatch: true } : null;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (auth.user(); as u) {
      <div class="app-card app-hero p-4 p-md-5 mb-4 d-flex flex-wrap align-items-center gap-3 gap-md-4">
        <span class="avatar">{{ initials(u.fullName || u.username) }}</span>
        <div class="flex-grow-1 min-w-0">
          <h1 class="h3 fw-bold mb-1">{{ u.fullName || u.username }}</h1>
          <div class="hero-muted text-truncate">{{ '@' + u.username }} · {{ u.email }}</div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <span class="hero-chip"><i class="bi bi-shield-check"></i> {{ roleKeys[u.role] | t }}</span>
          <span class="hero-chip"><i class="bi bi-calendar3"></i> {{ 'dashboard.memberSince' | t }} {{ u.createdAt | date: 'yyyy-MM-dd' }}</span>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-7">
          <section class="app-card p-4 mb-3">
            <div class="form-section-title"><i class="bi bi-person"></i> {{ 'auth.profile' | t }}</div>
            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" novalidate>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">{{ 'auth.firstName' | t }}</label>
                  <input type="text" class="form-control" formControlName="firstName" maxlength="150" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">{{ 'auth.lastName' | t }}</label>
                  <input type="text" class="form-control" formControlName="lastName" maxlength="150" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">{{ 'common.phone' | t }}</label>
                  <input type="tel" class="form-control" formControlName="phone" maxlength="20" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">{{ 'auth.language' | t }}</label>
                  <select class="form-select" formControlName="language">
                    <option value="en">English</option>
                    <option value="ar">العربية</option>
                  </select>
                </div>
              </div>
              <button type="submit" class="btn btn-app-primary mt-3" [disabled]="savingProfile()">
                @if (savingProfile()) {
                  <span class="spinner-border spinner-border-sm me-1"></span>
                }
                {{ 'auth.saveProfile' | t }}
              </button>
            </form>
          </section>

          <section class="app-card p-4">
            <div class="form-section-title"><i class="bi bi-key"></i> {{ 'auth.changePassword' | t }}</div>
            <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" novalidate>
              <div class="row g-3">
                <div class="col-md-12">
                  <label class="form-label">{{ 'auth.currentPassword' | t }}</label>
                  <input type="password" class="form-control" formControlName="currentPassword" autocomplete="current-password" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">{{ 'auth.newPassword' | t }}</label>
                  <input type="password" class="form-control" formControlName="newPassword" autocomplete="new-password" />
                  <small class="text-app-muted">{{ 'auth.passwordHint' | t }}</small>
                </div>
                <div class="col-md-6">
                  <label class="form-label">{{ 'auth.newPasswordConfirm' | t }}</label>
                  <input type="password" class="form-control" formControlName="newPasswordConfirm" autocomplete="new-password" />
                  @if (passwordForm.errors?.['mismatch'] && passwordForm.controls.newPasswordConfirm.touched) {
                    <small class="text-danger">{{ 'auth.passwordMismatch' | t }}</small>
                  }
                </div>
              </div>
              <button type="submit" class="btn btn-outline-primary mt-3" [disabled]="savingPassword()">
                @if (savingPassword()) {
                  <span class="spinner-border spinner-border-sm me-1"></span>
                }
                {{ 'auth.changePassword' | t }}
              </button>
            </form>
          </section>
        </div>

        <div class="col-lg-5">
          <section class="app-card p-4 mb-3">
            <div class="form-section-title"><i class="bi bi-shield-lock"></i> {{ 'dashboard.yourPermissions' | t }}</div>
            <ul class="list-unstyled mb-0">
              @for (perm of permissionRows(); track perm.key) {
                <li class="d-flex align-items-center gap-2 py-1">
                  <i class="bi" [class.bi-check-circle-fill]="perm.on" [class.text-success]="perm.on" [class.bi-x-circle]="!perm.on" [class.text-app-muted]="!perm.on"></i>
                  <span [class.text-app-muted]="!perm.on">{{ perm.key | t }}</span>
                </li>
              }
            </ul>
          </section>

          @if (auth.is('admin')) {
            <section class="app-card p-4">
              <div class="form-section-title"><i class="bi bi-sliders"></i> {{ 'dashboard.systemControl' | t }}</div>
              @if (admin(); as a) {
                <div class="row g-2 mb-3 text-center">
                  <div class="col-4">
                    <div class="mini-stat">
                      <div class="fw-bold fs-5">{{ a.totalUsers }}</div>
                      <small class="text-app-muted">{{ 'dashboard.totalUsers' | t }}</small>
                    </div>
                  </div>
                  <div class="col-4">
                    <div class="mini-stat">
                      <div class="fw-bold fs-5">{{ a.totalEvaluations }}</div>
                      <small class="text-app-muted">{{ 'dashboard.totalEvaluations' | t }}</small>
                    </div>
                  </div>
                  <div class="col-4">
                    <div class="mini-stat">
                      <div class="fw-bold fs-5">{{ a.unreadContacts }}</div>
                      <small class="text-app-muted">{{ 'dashboard.unread' | t }}</small>
                    </div>
                  </div>
                </div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                  <span class="text-app-muted small">{{ 'dashboard.currentStatus' | t }}</span>
                  <span class="pill" [class.pill-on]="a.systemSettings.isSystemOpen" [class.pill-warn]="!a.systemSettings.isSystemOpen">
                    <i class="bi" [class.bi-unlock]="a.systemSettings.isSystemOpen" [class.bi-lock]="!a.systemSettings.isSystemOpen"></i>
                    {{ (a.systemSettings.isSystemOpen ? 'dashboard.systemOpen' : 'dashboard.systemClosed') | t }}
                  </span>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <button
                    class="btn btn-sm"
                    [class.btn-app-accent]="a.systemSettings.isSystemOpen"
                    [class.btn-app-primary]="!a.systemSettings.isSystemOpen"
                    [disabled]="toggling()"
                    (click)="toggleSystem(a.systemSettings)"
                  >
                    {{ (a.systemSettings.isSystemOpen ? 'dashboard.closeSystem' : 'dashboard.openSystem') | t }}
                  </button>
                  <a class="btn btn-sm btn-outline-secondary" routerLink="/system-settings">{{ 'dashboard.manageSettings' | t }}</a>
                </div>
              }
            </section>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .avatar {
        width: 76px;
        height: 76px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        font-size: 1.6rem;
        font-weight: 800;
        background: linear-gradient(135deg, var(--palette-sand), var(--palette-amber));
        color: var(--palette-midnight);
        box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.1);
      }
      .hero-chip {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.35rem 0.85rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.14);
        font-size: 0.85rem;
      }
      .mini-stat {
        padding: 0.75rem 0.4rem;
        border-radius: 14px;
        background: var(--app-surface-2);
        border: 1px solid var(--app-border);
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly dashboard = inject(DashboardService);
  private readonly settings = inject(SystemSettingsService);
  private readonly systemStatus = inject(SystemStatusService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly i18n = inject(TranslationService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly roleKeys = ROLE_KEYS;

  readonly savingProfile = signal(false);
  readonly savingPassword = signal(false);
  readonly toggling = signal(false);
  readonly admin = signal<{ totalUsers: number; totalEvaluations: number; unreadContacts: number; systemSettings: SystemSettings } | null>(null);

  readonly profileForm = this.fb.nonNullable.group({
    firstName: [''],
    lastName: [''],
    phone: [''],
    language: ['en' as Language],
  });

  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPasswordConfirm: ['', Validators.required],
    },
    { validators: matchNewPasswords },
  );

  permissionRows(): { key: string; on: boolean }[] {
    const p = this.auth.permissions();
    return [
      { key: 'perm.create', on: !!p?.canCreate },
      { key: 'perm.edit', on: !!p?.canEdit },
      { key: 'perm.delete', on: !!p?.canDelete },
      { key: 'perm.viewContacts', on: !!p?.canViewContacts },
      { key: 'perm.admin', on: !!p?.canManageSystem },
    ];
  }

  ngOnInit(): void {
    const u = this.auth.user();
    if (u) {
      this.profileForm.patchValue({
        firstName: u.firstName ?? '',
        lastName: u.lastName ?? '',
        phone: u.phone ?? '',
        language: (u.language as Language) || 'en',
      });
    }
    this.dashboard.me().subscribe((res) => {
      this.auth.setUser(res.user);
      if (res.admin) this.admin.set(res.admin);
    });
  }

  initials(name: string): string {
    return initialsOf(name);
  }

  saveProfile(): void {
    if (this.savingProfile()) return;
    this.savingProfile.set(true);
    const v = this.profileForm.getRawValue();
    this.auth.updateProfile({ ...v, phone: v.phone || null }).subscribe({
      next: (res) => {
        this.savingProfile.set(false);
        this.toast.success(res.message);
        this.i18n.setLanguage(v.language);
        this.auth.loadProfile().subscribe();
      },
      error: () => this.savingProfile.set(false),
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid || this.savingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    this.auth.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        // The API revokes every refresh token, so sign in again with the new password.
        this.savingPassword.set(false);
        this.toast.success(this.i18n.translate('auth.passwordChangedRelogin'));
        this.auth.clearSession();
        this.router.navigateByUrl('/login');
      },
      error: () => this.savingPassword.set(false),
    });
  }

  async toggleSystem(current: SystemSettings): Promise<void> {
    const closing = current.isSystemOpen;
    if (closing) {
      const ok = await this.confirm.confirm({ title: this.i18n.translate('dashboard.closeSystem'), body: this.i18n.translate('settings.closeConfirm') });
      if (!ok) return;
    }
    this.toggling.set(true);
    this.settings.toggle().subscribe({
      next: (res) => {
        this.toggling.set(false);
        this.toast.success(res.message);
        const a = this.admin();
        if (a) this.admin.set({ ...a, systemSettings: res.settings });
        this.systemStatus.load().subscribe();
      },
      error: () => this.toggling.set(false),
    });
  }
}
