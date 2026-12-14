import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { ContactMessage } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { ContactsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-contact-list',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-envelope"
      title="contact.inbox"
      subtitle="contact.inboxSubtitle"
      searchPlaceholder="contact.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
    />

    <div class="d-flex align-items-center gap-2 mb-3">
      <label class="text-app-muted small mb-0">{{ 'contact.filterRead' | t }}</label>
      <select class="form-select form-select-sm w-auto" [ngModel]="readFilter" (ngModelChange)="setRead($event)">
        <option value="">{{ 'common.all' | t }}</option>
        <option value="false">{{ 'contact.unread' | t }}</option>
        <option value="true">{{ 'contact.read' | t }}</option>
      </select>
    </div>

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('isRead')">{{ 'common.status' | t }} <i class="bi {{ sortIcon('isRead') }}"></i></th>
              <th class="sortable" (click)="toggleSort('name')">{{ 'common.name' | t }} <i class="bi {{ sortIcon('name') }}"></i></th>
              <th>{{ 'common.email' | t }}</th>
              <th class="sortable" (click)="toggleSort('subject')">{{ 'contact.subject' | t }} <i class="bi {{ sortIcon('subject') }}"></i></th>
              <th class="sortable" (click)="toggleSort('createdAt')">{{ 'contact.received' | t }} <i class="bi {{ sortIcon('createdAt') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (c of data()?.items ?? []; track c.id) {
              <tr [class.fw-semibold]="!c.isRead" class="clickable" (click)="toggleOpen(c.id)">
                <td>
                  <span class="pill" [class.pill-warn]="!c.isRead" [class.pill-off]="c.isRead">
                    {{ (c.isRead ? 'contact.read' : 'contact.unread') | t }}
                  </span>
                </td>
                <td>{{ c.name }}</td>
                <td><a [href]="'mailto:' + c.email" (click)="$event.stopPropagation()">{{ c.email }}</a></td>
                <td>{{ c.subject }}</td>
                <td class="text-nowrap">{{ c.createdAt | date: 'yyyy-MM-dd HH:mm' }}</td>
                <td class="text-end text-nowrap" (click)="$event.stopPropagation()">
                  <button
                    class="btn btn-sm btn-outline-secondary me-1"
                    [title]="(c.isRead ? 'contact.markUnread' : 'contact.markRead') | t"
                    (click)="toggleRead(c)"
                  >
                    <i class="bi" [class.bi-envelope-open]="!c.isRead" [class.bi-envelope]="c.isRead"></i>
                  </button>
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/contacts', c.id, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(c))">
                      <i class="bi bi-trash"></i>
                    </button>
                  }
                </td>
              </tr>
              @if (openId() === c.id) {
                <tr class="message-row">
                  <td colspan="6">
                    @if (c.phone) {
                      <div class="small text-app-muted mb-1"><i class="bi bi-telephone"></i> {{ c.phone }}</div>
                    }
                    <div class="message-body">{{ c.message }}</div>
                  </td>
                </tr>
              }
            } @empty {
              <tr>
                <td colspan="6" class="text-center text-app-muted py-4">{{ (loading() ? 'app.loading' : 'common.noResults') | t }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
  styles: [
    `
      .clickable {
        cursor: pointer;
      }
      .message-row td {
        background: color-mix(in srgb, var(--palette-sand) 25%, transparent);
      }
      :host-context([data-theme='dark']) .message-row td {
        background: color-mix(in srgb, var(--palette-slate) 30%, transparent);
      }
      .message-body {
        white-space: pre-wrap;
      }
    `,
  ],
})
export class ContactListComponent extends ListPageBase<ContactMessage> {
  private readonly service = inject(ContactsService);
  readonly auth = inject(AuthService);
  readonly openId = signal<number | null>(null);
  readFilter = '';

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  protected override query(extra?: ListQuery): ListQuery {
    return super.query({ isRead: this.readFilter || undefined, ...extra });
  }

  setRead(value: string): void {
    this.readFilter = value;
    this.page = 1;
    this.load();
  }

  /** Expanding an unread message marks it read. */
  toggleOpen(id: number): void {
    const opening = this.openId() !== id;
    this.openId.set(opening ? id : null);
    const msg = this.data()?.items.find((m) => m.id === id);
    if (opening && msg && !msg.isRead) this.toggleRead(msg);
  }

  toggleRead(c: ContactMessage): void {
    const request = c.isRead ? this.service.markUnread(c.id) : this.service.markRead(c.id);
    request.subscribe((updated) => this.replace(updated));
  }

  remove(c: ContactMessage) {
    return () => this.service.remove(c.id);
  }

  private replace(updated: ContactMessage): void {
    const d = this.data();
    if (!d) return;
    this.data.set({ ...d, items: d.items.map((m) => (m.id === updated.id ? { ...m, isRead: updated.isRead } : m)) });
  }
}
