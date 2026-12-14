import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { Paginated } from '../../core/models/common.models';

/** Page navigator bound to a Paginated<T> result. Emits the requested page number. */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (data(); as d) {
      @if (d.total > d.limit) {
        <nav class="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3">
          <span class="text-app-muted small">{{ 'common.page' | t: { page: d.page, pages: d.pages } }}</span>
          <ul class="pagination mb-0">
            <li class="page-item" [class.disabled]="d.page <= 1">
              <button class="page-link" (click)="go(d.page - 1)">{{ 'common.previous' | t }}</button>
            </li>
            @for (p of pages(); track p) {
              <li class="page-item" [class.active]="p === d.page">
                <button class="page-link" (click)="go(p)">{{ p }}</button>
              </li>
            }
            <li class="page-item" [class.disabled]="d.page >= d.pages">
              <button class="page-link" (click)="go(d.page + 1)">{{ 'common.next' | t }}</button>
            </li>
          </ul>
        </nav>
      }
    }
  `,
})
export class PaginationComponent {
  readonly data = input<Paginated<unknown> | null>(null);
  readonly pageChange = output<number>();

  readonly pages = computed(() => {
    const d = this.data();
    if (!d) return [];
    const total = d.pages;
    const current = d.page;
    const span = 2;
    const start = Math.max(1, current - span);
    const end = Math.min(total, current + span);
    const result: number[] = [];
    for (let i = start; i <= end; i++) result.push(i);
    return result;
  });

  go(page: number): void {
    const d = this.data();
    if (!d || page < 1 || page > d.pages || page === d.page) return;
    this.pageChange.emit(page);
  }
}
