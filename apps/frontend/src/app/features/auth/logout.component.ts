import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-logout',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row justify-content-center">
      <div class="col-md-6 col-lg-5">
        <div class="app-card p-4 p-md-5 text-center mt-4">
          <div class="logout-icon"><i class="bi bi-box-arrow-right"></i></div>
          <h1 class="h4 mt-3">{{ 'nav.logout' | t }}</h1>
          <p class="text-app-muted">{{ 'auth.logoutConfirm' | t }}</p>
          <div class="d-flex gap-2 justify-content-center mt-4">
            <button class="btn btn-danger" (click)="confirm()" [disabled]="loading()">
              @if (loading()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              {{ 'nav.logout' | t }}
            </button>
            <a routerLink="/dashboard/me" class="btn btn-outline-secondary">{{ 'common.cancel' | t }}</a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .logout-icon {
        width: 72px;
        height: 72px;
        margin: 0 auto;
        border-radius: 22px;
        display: grid;
        place-items: center;
        font-size: 1.9rem;
        color: var(--palette-midnight);
        background: linear-gradient(135deg, var(--palette-sand), var(--palette-amber));
        box-shadow: 0 14px 30px -12px rgba(217, 119, 6, 0.7);
      }
    `,
  ],
})
export class LogoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly loading = signal(false);

  confirm(): void {
    this.loading.set(true);
    this.auth.logout().subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.router.navigateByUrl('/login');
      },
      error: () => this.router.navigateByUrl('/login'),
    });
  }
}
