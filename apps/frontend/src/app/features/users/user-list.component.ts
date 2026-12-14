import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { User } from '../../core/models/auth.models';
import type { ListQuery } from '../../core/models/common.models';
import { AuthService } from '../../core/services/auth.service';
import { UsersService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ROLE_KEYS } from '../../shared/utils/labels';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-person-gear"
      title="users.title"
      subtitle="users.subtitle"
      addLabel="users.add"
      searchPlaceholder="users.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/users/new')"
    />

    <div class="d-flex align-items-center gap-2 mb-3">
      <label class="text-app-muted small mb-0">{{ 'users.filterRole' | t }}</label>
      <select class="form-select form-select-sm w-auto" [ngModel]="roleFilter" (ngModelChange)="setRole($event)">
        <option value="">{{ 'common.all' | t }}</option>
        <option value="admin">{{ 'users.roleAdmin' | t }}</option>
        <option value="user">{{ 'users.roleUser' | t }}</option>
        <option value="guest">{{ 'users.roleGuest' | t }}</option>
      </select>
    </div>

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('username')">{{ 'auth.username' | t }} <i class="bi {{ sortIcon('username') }}"></i></th>
              <th>{{ 'common.name' | t }}</th>
              <th class="sortable" (click)="toggleSort('email')">{{ 'common.email' | t }} <i class="bi {{ sortIcon('email') }}"></i></th>
              <th class="sortable" (click)="toggleSort('role')">{{ 'users.role' | t }} <i class="bi {{ sortIcon('role') }}"></i></th>
              <th>{{ 'common.status' | t }}</th>
              <th class="sortable" (click)="toggleSort('lastLogin')">{{ 'users.lastLogin' | t }} <i class="bi {{ sortIcon('lastLogin') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (u of data()?.items ?? []; track u.id) {
              <tr>
                <td class="fw-semibold">{{ u.username }}</td>
                <td>{{ u.fullName || ('common.na' | t) }}</td>
                <td>{{ u.email }}</td>
                <td>
                  <span class="pill" [class.pill-warn]="u.role === 'admin'" [class.pill-on]="u.role === 'user'" [class.pill-off]="u.role === 'guest'">
                    {{ roleKeys[u.role] | t }}
                  </span>
                </td>
                <td>
                  <span class="pill" [class.pill-on]="u.isActive" [class.pill-off]="!u.isActive">
                    {{ (u.isActive ? 'common.active' : 'common.inactive') | t }}
                  </span>
                </td>
                <td class="text-nowrap">{{ u.lastLogin ? (u.lastLogin | date: 'yyyy-MM-dd HH:mm') : ('common.na' | t) }}</td>
                <td class="text-end text-nowrap">
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/users', u.id, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (u.id !== auth.user()?.id) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(u))">
                      <i class="bi bi-trash"></i>
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="text-center text-app-muted py-4">{{ (loading() ? 'app.loading' : 'common.noResults') | t }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
})
export class UserListComponent extends ListPageBase<User> {
  private readonly service = inject(UsersService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  readonly roleKeys = ROLE_KEYS;
  roleFilter = '';

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  protected override query(extra?: ListQuery): ListQuery {
    return super.query({ role: this.roleFilter || undefined, ...extra });
  }

  setRole(value: string): void {
    this.roleFilter = value;
    this.page = 1;
    this.load();
  }

  remove(u: User) {
    return () => this.service.remove(u.id);
  }
}
