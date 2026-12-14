import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Reusable list header: icon, title, subtitle, add button and a debounced search box. */
@Component({
  selector: 'app-list-page-header',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div class="d-flex align-items-center gap-3 min-w-0">
        <span class="header-icon"><i class="bi {{ icon() }}" aria-hidden="true"></i></span>
        <div class="min-w-0">
          <h1 class="page-title h4 mb-0">{{ title() | t }}</h1>
          @if (subtitle()) {
            <p class="text-app-muted small mb-0">{{ subtitle() | t }}</p>
          }
        </div>
      </div>
      @if (addLabel(); as label) {
        <button type="button" class="btn btn-app-primary d-inline-flex align-items-center gap-2" (click)="add.emit()">
          <i class="bi bi-plus-lg" aria-hidden="true"></i> {{ label | t }}
        </button>
      }
    </div>
    @if (searchable()) {
      <label class="search-box mb-3">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          type="search"
          [attr.aria-label]="searchPlaceholder() | t"
          [placeholder]="searchPlaceholder() | t"
          [ngModel]="search()"
          (ngModelChange)="searchChange.emit($event)"
          autocomplete="off"
        />
      </label>
    }
  `,
  styles: [
    `
      .header-icon {
        width: 48px;
        height: 48px;
        border-radius: 16px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        color: var(--palette-sand);
        font-size: 1.25rem;
        background:
          radial-gradient(80% 80% at 0% 100%, rgba(217, 119, 6, 0.55), transparent 70%),
          linear-gradient(135deg, var(--palette-midnight), var(--palette-slate));
        box-shadow: 0 10px 22px -10px rgba(11, 19, 43, 0.6);
      }
      .search-box {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        max-width: 520px;
        height: 46px;
        padding: 0 16px;
        border-radius: 999px;
        background: var(--app-surface);
        border: 1px solid var(--app-border);
        box-shadow: var(--app-shadow-sm);
        color: var(--app-muted);
        cursor: text;
        transition:
          border-color 0.18s ease,
          box-shadow 0.18s ease;
      }
      .search-box:focus-within {
        border-color: var(--palette-sky);
        box-shadow: 0 0 0 0.22rem rgba(91, 192, 222, 0.25);
      }
      .search-box input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: var(--app-text);
        font-size: 0.95rem;
      }
      .search-box input::placeholder {
        color: var(--app-muted);
        opacity: 0.8;
      }
    `,
  ],
})
export class ListPageHeaderComponent {
  readonly icon = input('bi-list-ul');
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly addLabel = input<string | null>(null);
  readonly searchable = input(true);
  readonly searchPlaceholder = input('common.search');
  readonly search = input('');
  readonly add = output<void>();
  readonly searchChange = output<string>();
}
