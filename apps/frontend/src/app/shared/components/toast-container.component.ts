import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

const ICONS: Record<string, string> = {
  success: 'bi-check-circle-fill',
  danger: 'bi-exclamation-octagon-fill',
  warning: 'bi-exclamation-triangle-fill',
  info: 'bi-info-circle-fill',
};

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast-item tone-{{ toast.kind }}" [attr.role]="toast.kind === 'danger' ? 'alert' : 'status'">
          <i class="bi {{ icon(toast.kind) }} toast-icon" aria-hidden="true"></i>
          <span class="flex-grow-1">{{ toast.text }}</span>
          <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="toasts.dismiss(toast.id)"></button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        top: 76px;
        inset-inline-end: 16px;
        z-index: 1080;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: min(calc(100vw - 32px), 380px);
      }
      .toast-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 16px;
        color: #eef2f8;
        background: var(--palette-midnight);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 18px 40px -14px rgba(11, 19, 43, 0.6);
        font-size: 0.9rem;
        animation: app-rise 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .toast-icon {
        font-size: 1.1rem;
        margin-top: 1px;
      }
      .tone-success .toast-icon {
        color: #5fd3a3;
      }
      .tone-danger .toast-icon {
        color: #f08a8a;
      }
      .tone-warning .toast-icon {
        color: var(--palette-amber);
      }
      .tone-info .toast-icon {
        color: var(--palette-sky);
      }
      .btn-close {
        font-size: 0.7rem;
        margin-top: 4px;
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toasts = inject(ToastService);

  icon(kind: string): string {
    return ICONS[kind] ?? ICONS['info'];
  }
}
