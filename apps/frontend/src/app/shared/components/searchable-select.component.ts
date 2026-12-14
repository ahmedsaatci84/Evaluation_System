import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface SelectOption<T = unknown> {
  value: T;
  label: string;
}

let nextId = 0;

/**
 * Dropdown with a built-in search box. Works with formControlName / ngModel.
 * Usage: <app-searchable-select formControlName="profId" [options]="opts" [noneLabel]="'common.none' | t" />
 */
@Component({
  selector: 'app-searchable-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchableSelectComponent), multi: true }],
  host: {
    class: 'd-block position-relative',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close(true)',
  },
  template: `
    <button
      #trigger
      type="button"
      class="form-select text-start"
      [id]="inputId()"
      [disabled]="disabled()"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="listId"
      (click)="toggle()"
      (blur)="onTouched()"
    >
      <span [class.text-app-muted]="!selectedLabel()">{{ selectedLabel() || noneLabel() }}</span>
    </button>

    @if (open()) {
      <div class="dropdown-menu show w-100 p-2 shadow-sm" style="max-height: 20rem; overflow: hidden; display: flex; flex-direction: column">
        <input
          #search
          type="search"
          class="form-control form-control-sm mb-2"
          [placeholder]="searchPlaceholder()"
          [attr.aria-label]="searchPlaceholder()"
          [attr.aria-controls]="listId"
          [attr.aria-activedescendant]="activeIndex() >= 0 ? listId + '-' + activeIndex() : null"
          [value]="query()"
          (input)="onQuery($any($event.target).value)"
          (keydown.arrowdown)="move(1, $event)"
          (keydown.arrowup)="move(-1, $event)"
          (keydown.enter)="pickActive($event)"
        />
        <div class="overflow-auto" role="listbox" [id]="listId">
          @if (allowNone()) {
            <button
              type="button"
              role="option"
              class="dropdown-item rounded"
              [class.active]="value() === null"
              [attr.aria-selected]="value() === null"
              (click)="pick(null)"
            >
              {{ noneLabel() }}
            </button>
          }
          @for (o of filtered(); track o.value; let i = $index) {
            <button
              type="button"
              role="option"
              class="dropdown-item rounded"
              [id]="listId + '-' + i"
              [class.active]="o.value === value()"
              [class.bg-body-secondary]="i === activeIndex() && o.value !== value()"
              [attr.aria-selected]="o.value === value()"
              (click)="pick(o.value)"
              (mouseenter)="activeIndex.set(i)"
            >
              {{ o.label }}
            </button>
          } @empty {
            <div class="px-2 py-1 small text-app-muted">{{ noResultsLabel() }}</div>
          }
        </div>
      </div>
    }
  `,
})
export class SearchableSelectComponent implements ControlValueAccessor {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly options = input<SelectOption[]>([]);
  readonly noneLabel = input('—');
  readonly allowNone = input(true);
  readonly searchPlaceholder = input('Search...');
  readonly noResultsLabel = input('No results found');
  readonly inputId = input<string | null>(null);

  readonly listId = `searchable-select-${nextId++}`;
  readonly value = signal<unknown>(null);
  readonly disabled = signal(false);
  readonly open = signal(false);
  readonly query = signal('');
  readonly activeIndex = signal(-1);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');

  readonly selectedLabel = computed(() => this.options().find((o) => o.value === this.value())?.label ?? '');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.options();
    return q ? list.filter((o) => o.label.toLowerCase().includes(q)) : list;
  });

  private onChange: (v: unknown) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(v: unknown): void {
    this.value.set(v ?? null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    if (isDisabled) this.close();
  }

  toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    this.query.set('');
    this.activeIndex.set(-1);
    this.open.set(true);
    setTimeout(() => this.search()?.nativeElement.focus());
  }

  close(refocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.trigger().nativeElement.focus();
  }

  onQuery(q: string): void {
    this.query.set(q);
    this.activeIndex.set(this.filtered().length ? 0 : -1);
  }

  move(delta: number, event: Event): void {
    event.preventDefault();
    const n = this.filtered().length;
    if (!n) return;
    this.activeIndex.update((i) => (i + delta + n) % n);
    document.getElementById(`${this.listId}-${this.activeIndex()}`)?.scrollIntoView({ block: 'nearest' });
  }

  pickActive(event: Event): void {
    event.preventDefault();
    const o = this.filtered()[this.activeIndex()];
    if (o) this.pick(o.value);
  }

  pick(v: unknown): void {
    this.value.set(v);
    this.onChange(v);
    this.onTouched();
    this.close(true);
  }

  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }
}
