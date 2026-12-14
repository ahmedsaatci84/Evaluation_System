import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { LocationItem } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { LocationsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-location-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-geo-alt"
      title="location.title"
      subtitle="location.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'location.add' : null"
      searchPlaceholder="location.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/locations/new')"
    />

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('id')">{{ 'common.id' | t }} <i class="bi {{ sortIcon('id') }}"></i></th>
              <th class="sortable" (click)="toggleSort('locationName')">{{ 'location.name' | t }} <i class="bi {{ sortIcon('locationName') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (l of data()?.items ?? []; track l.id) {
              <tr>
                <td class="fw-semibold">{{ l.id }}</td>
                <td><i class="bi bi-geo-alt-fill text-app-muted me-1"></i> {{ l.locationName ?? ('common.na' | t) }}</td>
                <td class="text-end text-nowrap">
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/locations', l.id, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(l))">
                      <i class="bi bi-trash"></i>
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="3" class="text-center text-app-muted py-4">{{ (loading() ? 'app.loading' : 'common.noResults') | t }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
})
export class LocationListComponent extends ListPageBase<LocationItem> {
  private readonly service = inject(LocationsService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  remove(l: LocationItem) {
    return () => this.service.remove(l.id);
  }
}
