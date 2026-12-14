import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { Evaluation } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { EvaluationsService, ReportsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { openBlob } from '../../shared/utils/file-download';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-evaluation-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-clipboard-check"
      title="evaluation.title"
      subtitle="evaluation.subtitle"
      addLabel="evaluation.add"
      searchPlaceholder="evaluation.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/evaluations/new')"
    />

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('id')">{{ 'common.id' | t }} <i class="bi {{ sortIcon('id') }}"></i></th>
              <th class="sortable" (click)="toggleSort('participant')">{{ 'evaluation.participant' | t }} <i class="bi {{ sortIcon('participant') }}"></i></th>
              <th class="sortable" (click)="toggleSort('trainId')">{{ 'evaluation.session' | t }} <i class="bi {{ sortIcon('trainId') }}"></i></th>
              <th class="sortable" (click)="toggleSort('course')">{{ 'evaluation.course' | t }} <i class="bi {{ sortIcon('course') }}"></i></th>
              <th class="sortable" (click)="toggleSort('professor')">{{ 'evaluation.professor' | t }} <i class="bi {{ sortIcon('professor') }}"></i></th>
              <th class="sortable" (click)="toggleSort('trainDate')">{{ 'common.date' | t }} <i class="bi {{ sortIcon('trainDate') }}"></i></th>
              <th>{{ 'evaluation.avg' | t }}</th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (e of data()?.items ?? []; track e.id) {
              <tr>
                <td class="fw-semibold">{{ e.id }}</td>
                <td>{{ e.participant?.participantName ?? ('common.na' | t) }}</td>
                <td>#{{ e.trainId ?? '-' }}</td>
                <td>{{ e.train?.course?.courseName ?? ('common.na' | t) }}</td>
                <td>{{ e.train?.professor?.profName ?? ('common.na' | t) }}</td>
                <td class="text-nowrap">{{ e.train?.trainDate?.slice(0, 10) ?? ('common.na' | t) }}</td>
                <td>
                  @if (e.average !== null) {
                    <span class="pill" [class.pill-on]="e.average >= 7" [class.pill-warn]="e.average < 7">{{ e.average.toFixed(1) }}</span>
                  } @else {
                    <span class="text-app-muted">-</span>
                  }
                </td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-outline-secondary me-1" [title]="'common.pdf' | t" (click)="pdf(e)">
                    <i class="bi bi-file-earmark-pdf"></i>
                  </button>
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/evaluations', e.id, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(e))">
                      <i class="bi bi-trash"></i>
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8" class="text-center text-app-muted py-4">{{ (loading() ? 'app.loading' : 'evaluation.empty') | t }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
})
export class EvaluationListComponent extends ListPageBase<Evaluation> {
  private readonly service = inject(EvaluationsService);
  private readonly reports = inject(ReportsService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  remove(e: Evaluation) {
    return () => this.service.remove(e.id);
  }

  pdf(e: Evaluation): void {
    this.reports.evaluationPdf(e.id).subscribe(openBlob);
  }
}
