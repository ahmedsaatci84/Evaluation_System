import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { ThemeService } from '../../core/services/theme.service';
import { SystemStatusService } from '../../core/services/system.service';

/** Standalone maintenance page shown when the API returns SYSTEM_CLOSED (admins bypass it). */
@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [RouterLink, DatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-wrap">
      <div class="auth-top">
        <span class="brand-mark">
          <span class="brand-logo"><i class="bi bi-mortarboard-fill" aria-hidden="true"></i></span>
          <span>{{ 'app.title' | t }}</span>
        </span>
        <div class="auth-top-controls">
          <button type="button" class="icon-btn on-dark" (click)="i18n.toggle()" [attr.aria-label]="'ui.switchLanguage' | t">
            <i class="bi bi-translate" aria-hidden="true"></i>
            <span>{{ i18n.lang() === 'en' ? 'العربية' : 'EN' }}</span>
          </button>
          <button type="button" class="icon-btn on-dark" (click)="theme.toggle()" [attr.aria-label]="'ui.toggleTheme' | t">
            <i class="bi bi-circle-half" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div class="auth-card auth-wide app-card text-center">
        <div class="tools-icon"><i class="bi bi-tools" aria-hidden="true"></i></div>
        <h1 class="auth-title">{{ 'maintenance.title' | t }}</h1>
        <p class="lead text-app-muted mb-3">{{ status.status()?.closureMessage }}</p>
        <div class="pulse-bar my-4" role="status" [attr.aria-label]="'app.loading' | t"><span></span></div>
        @if (status.status()?.closureEndDate; as end) {
          <div class="alert alert-info d-inline-flex align-items-center gap-2">
            <i class="bi bi-clock-history" aria-hidden="true"></i>
            <span><strong>{{ 'maintenance.backSoon' | t }}:</strong> {{ end | date: 'medium' }}</span>
          </div>
        }
        <p class="text-app-muted mb-4">{{ 'maintenance.apology' | t }}</p>
        <a routerLink="/login" class="btn btn-app-primary d-inline-flex align-items-center gap-2">
          <i class="bi bi-person-lock" aria-hidden="true"></i> {{ 'maintenance.adminLogin' | t }}
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .tools-icon {
        width: 76px;
        height: 76px;
        margin: 0 auto 1.25rem;
        border-radius: 24px;
        display: grid;
        place-items: center;
        font-size: 2rem;
        color: var(--palette-midnight);
        background: linear-gradient(135deg, var(--palette-sand), var(--palette-amber));
        box-shadow: 0 14px 30px -10px rgba(217, 119, 6, 0.7);
      }
      .pulse-bar {
        height: 6px;
        max-width: 220px;
        margin-inline: auto;
        border-radius: 999px;
        overflow: hidden;
        background: var(--app-chart-track);
      }
      .pulse-bar span {
        display: block;
        width: 40%;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, var(--palette-sky), var(--palette-amber));
        animation: slide 1.6s ease-in-out infinite;
      }
      @keyframes slide {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(250%);
        }
      }
    `,
  ],
})
export class MaintenanceComponent {
  readonly status = inject(SystemStatusService);
  readonly i18n = inject(TranslationService);
  readonly theme = inject(ThemeService);
}
