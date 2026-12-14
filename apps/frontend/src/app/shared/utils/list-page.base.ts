import { Directive, type OnInit, inject, signal } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ListQuery, MessageResult, Paginated } from '../../core/models/common.models';
import type { Observable } from 'rxjs';
import { ConfirmService } from '../components/confirm.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Shared list-page state: search (debounced), sorting, paging and loading.
 * Subclasses implement `fetch(query)`.
 */
@Directive()
export abstract class ListPageBase<T> implements OnInit {
  readonly data = signal<Paginated<T> | null>(null);
  readonly loading = signal(false);
  readonly search = signal('');
  protected page = 1;
  protected sort?: string;
  protected order: 'asc' | 'desc' = 'asc';
  protected readonly limit = 20;
  private readonly search$ = new Subject<string>();
  protected readonly confirmService = inject(ConfirmService);
  protected readonly toastService = inject(ToastService);

  protected abstract fetch(query: ListQuery): Observable<Paginated<T>>;

  constructor() {
    this.search$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe((value) => {
      this.search.set(value);
      this.page = 1;
      this.load();
    });
  }

  ngOnInit(): void {
    this.load();
  }

  onSearch(value: string): void {
    this.search$.next(value);
  }

  onPage(page: number): void {
    this.page = page;
    this.load();
  }

  toggleSort(key: string): void {
    if (this.sort === key) {
      this.order = this.order === 'asc' ? 'desc' : 'asc';
    } else {
      this.sort = key;
      this.order = 'asc';
    }
    this.load();
  }

  /** Sort indicator icon for a column header. */
  sortIcon(key: string): string {
    if (this.sort !== key) return 'bi-arrow-down-up opacity-25';
    return this.order === 'asc' ? 'bi-sort-up' : 'bi-sort-down';
  }

  /** Confirm, delete, toast the API message and reload the current page. */
  async confirmDelete(request: () => Observable<MessageResult>, body?: string): Promise<void> {
    if (!(await this.confirmService.confirm(body ? { body } : undefined))) return;
    request().subscribe((res) => {
      this.toastService.success(res.message);
      const d = this.data();
      if (d && d.items.length === 1 && this.page > 1) this.page--;
      this.load();
    });
  }

  protected query(extra?: ListQuery): ListQuery {
    return { page: this.page, limit: this.limit, search: this.search() || undefined, sort: this.sort, order: this.order, ...extra };
  }

  load(extra?: ListQuery): void {
    this.loading.set(true);
    this.fetch(this.query(extra)).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
