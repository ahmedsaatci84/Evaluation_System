import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { Professor } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { ProfessorsService, ReportsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { openBlob } from '../../shared/utils/file-download';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-professor-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-person-badge"
      title="professor.title"
      subtitle="professor.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'professor.add' : null"
      searchPlaceholder="professor.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/professors/new')"
    />

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('profId')">{{ 'professor.id' | t }} <i class="bi {{ sortIcon('profId') }}"></i></th>
              <th class="sortable" (click)="toggleSort('profName')">{{ 'professor.name' | t }} <i class="bi {{ sortIcon('profName') }}"></i></th>
              <th class="sortable" (click)="toggleSort('profPhone')">{{ 'professor.phone' | t }} <i class="bi {{ sortIcon('profPhone') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (p of data()?.items ?? []; track p.profId) {
              <tr>
                <td class="fw-semibold">{{ p.profId }}</td>
                <td>{{ p.profName ?? ('common.na' | t) }}</td>
                <td>{{ p.profPhone ?? ('common.na' | t) }}</td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-outline-secondary me-1" [title]="'professor.report' | t" (click)="report(p)">
                    <i class="bi bi-file-earmark-pdf"></i>
                  </button>
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/professors', p.profId, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(p))">
                      <i class="bi bi-trash"></i>
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="text-center text-app-muted py-4">
                  {{ (loading() ? 'app.loading' : 'common.noResults') | t }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
})
export class ProfessorListComponent extends ListPageBase<Professor> {
  private readonly service = inject(ProfessorsService);
  private readonly reports = inject(ReportsService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  remove(p: Professor) {
    return () => this.service.remove(p.profId);
  }

  report(p: Professor): void {
    this.reports.professorPdf(p.profId).subscribe(openBlob);
  }
}
