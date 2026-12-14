import { Directive, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import type { Observable } from 'rxjs';
import { TranslationService } from '../../core/i18n/translation.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Shared create/edit page state: reads `:id` from the route, tracks loading/saving,
 * toasts the API message on success and returns to the list page.
 * API errors are already toasted by the error interceptor (404 excepted, handled here).
 */
@Directive()
export abstract class FormPageBase {
  protected readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);
  protected readonly toast = inject(ToastService);
  protected readonly i18n = inject(TranslationService);

  /** List page to return to after save/cancel. */
  protected abstract readonly listUrl: string;

  readonly id: string | null = this.route.snapshot.paramMap.get('id');
  readonly isEdit = this.id !== null;
  readonly loadingItem = signal(false);
  readonly saving = signal(false);

  /** Loads the record being edited; a missing record toasts and goes back to the list. */
  protected loadItem<T>(source: Observable<T>, apply: (item: T) => void): void {
    this.loadingItem.set(true);
    source.subscribe({
      next: (item) => {
        apply(item);
        this.loadingItem.set(false);
      },
      error: (err: { status?: number }) => {
        this.loadingItem.set(false);
        if (err?.status === 404) {
          this.toast.error(this.i18n.translate('common.notFound'));
          this.back();
        }
      },
    });
  }

  /** Runs a save request; on success toasts its message and returns to the list. */
  protected save(request: Observable<{ message?: string }>): void {
    if (this.saving()) return;
    this.saving.set(true);
    request.subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res?.message) this.toast.success(res.message);
        this.back();
      },
      error: () => this.saving.set(false),
    });
  }

  back(): void {
    this.router.navigateByUrl(this.listUrl);
  }
}

/** '' or null -> null, otherwise a number (for optional numeric inputs). */
export function toNumberOrNull(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** ISO timestamp / date -> 'YYYY-MM-DD' for <input type="date">. */
export function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}
