import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { TrainingSession } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { ReportsService, TrainingSessionsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { openBlob } from '../../shared/utils/file-download';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-training-session-list',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-calendar-event"
      title="training.title"
      subtitle="training.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'training.add' : null"
      searchPlaceholder="training.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/training-sessions/new')"
    />

    <div class="d-flex align-items-center gap-2 mb-3">
      <label class="text-app-muted small mb-0">{{ 'common.status' | t }}</label>
      <select class="form-select form-select-sm w-auto" [ngModel]="activeFilter" (ngModelChange)="setActive($event)">
        <option value="">{{ 'common.all' | t }}</option>
        <option value="true">{{ 'common.active' | t }}</option>
        <option value="false">{{ 'common.inactive' | t }}</option>
      </select>
    </div>

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('trainId')">{{ 'training.trainId' | t }} <i class="bi {{ sortIcon('trainId') }}"></i></th>
              <th class="sortable" (click)="toggleSort('trainDate')">{{ 'training.date' | t }} <i class="bi {{ sortIcon('trainDate') }}"></i></th>
              <th class="sortable" (click)="toggleSort('course')">{{ 'training.course' | t }} <i class="bi {{ sortIcon('course') }}"></i></th>
              <th class="sortable" (click)="toggleSort('professor')">{{ 'training.professor' | t }} <i class="bi {{ sortIcon('professor') }}"></i></th>
              <th class="sortable" (click)="toggleSort('location')">{{ 'training.location' | t }} <i class="bi {{ sortIcon('location') }}"></i></th>
              <th class="sortable" (click)="toggleSort('isActive')">{{ 'common.status' | t }} <i class="bi {{ sortIcon('isActive') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (s of data()?.items ?? []; track s.trainId) {
              <tr>
                <td class="fw-semibold">#{{ s.trainId }}</td>
                <td class="text-nowrap">{{ s.trainDate?.slice(0, 10) ?? ('common.na' | t) }}</td>
                <td>{{ s.course?.courseName ?? ('common.na' | t) }}</td>
                <td>{{ s.professor?.profName ?? ('common.na' | t) }}</td>
                <td>{{ s.location?.locationName ?? ('common.na' | t) }}</td>
                <td>
                  <span class="pill" [class.pill-on]="s.isActive" [class.pill-off]="!s.isActive">
                    {{ (s.isActive ? 'common.active' : 'common.inactive') | t }}
                  </span>
                </td>
                <td class="text-end text-nowrap">
                  <a
                    class="btn btn-sm btn-outline-secondary me-1"
                    [routerLink]="['/training-participants']"
                    [queryParams]="{ trainId: s.trainId }"
                    [title]="'training.enrolled' | t"
                  >
                    <i class="bi bi-people"></i>
                  </a>
                  <button class="btn btn-sm btn-outline-secondary me-1" [title]="'training.evaluationsReport' | t" (click)="report(s)">
                    <i class="bi bi-file-earmark-pdf"></i>
                  </button>
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/training-sessions', s.trainId, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(s))">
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
export class TrainingSessionListComponent extends ListPageBase<TrainingSession> {
  private readonly service = inject(TrainingSessionsService);
  private readonly reports = inject(ReportsService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  activeFilter = '';

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  protected override query(extra?: ListQuery): ListQuery {
    return super.query({ isActive: this.activeFilter || undefined, ...extra });
  }

  setActive(value: string): void {
    this.activeFilter = value;
    this.page = 1;
    this.load();
  }

  remove(s: TrainingSession) {
    return () => this.service.remove(s.trainId);
  }

  report(s: TrainingSession): void {
    this.reports.trainingPdf(s.trainId).subscribe(openBlob);
  }
}
