import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { TrainingParticipant } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { TrainingParticipantsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-training-participant-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-person-check"
      title="enrolment.title"
      subtitle="enrolment.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'enrolment.add' : null"
      searchPlaceholder="enrolment.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="addNew()"
    />

    @if (trainId) {
      <div class="d-flex align-items-center gap-2 mb-3">
        <span class="pill pill-warn"><i class="bi bi-funnel"></i> {{ 'enrolment.session' | t }} #{{ trainId }}</span>
        <button class="btn btn-sm btn-link" (click)="clearSession()">{{ 'common.all' | t }}</button>
      </div>
    }

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('trainParticipantId')">{{ 'common.id' | t }} <i class="bi {{ sortIcon('trainParticipantId') }}"></i></th>
              <th class="sortable" (click)="toggleSort('participant')">{{ 'enrolment.participant' | t }} <i class="bi {{ sortIcon('participant') }}"></i></th>
              <th class="sortable" (click)="toggleSort('train')">{{ 'enrolment.session' | t }} <i class="bi {{ sortIcon('train') }}"></i></th>
              <th>{{ 'training.course' | t }}</th>
              <th class="sortable" (click)="toggleSort('evaluationDate')">{{ 'enrolment.evaluationDate' | t }} <i class="bi {{ sortIcon('evaluationDate') }}"></i></th>
              <th class="sortable" (click)="toggleSort('isActive')">{{ 'common.status' | t }} <i class="bi {{ sortIcon('isActive') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (tp of data()?.items ?? []; track tp.trainParticipantId) {
              <tr>
                <td class="fw-semibold">{{ tp.trainParticipantId }}</td>
                <td>{{ tp.participant?.participantName ?? ('common.na' | t) }}</td>
                <td>#{{ tp.trainId }}</td>
                <td>{{ tp.train?.course?.courseName ?? ('common.na' | t) }}</td>
                <td class="text-nowrap">{{ tp.evaluationDate?.slice(0, 10) ?? ('common.na' | t) }}</td>
                <td>
                  <span class="pill" [class.pill-on]="tp.isActive" [class.pill-off]="!tp.isActive">
                    {{ (tp.isActive ? 'common.active' : 'common.inactive') | t }}
                  </span>
                </td>
                <td class="text-end text-nowrap">
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/training-participants', tp.trainParticipantId, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(tp))">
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
export class TrainingParticipantListComponent extends ListPageBase<TrainingParticipant> {
  private readonly service = inject(TrainingParticipantsService);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  trainId: number | null = Number(this.route.snapshot.queryParamMap.get('trainId')) || null;

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  protected override query(extra?: ListQuery): ListQuery {
    return super.query({ trainId: this.trainId ?? undefined, ...extra });
  }

  clearSession(): void {
    this.trainId = null;
    this.page = 1;
    this.router.navigate([], { queryParams: {} });
    this.load();
  }

  addNew(): void {
    this.router.navigate(['/training-participants/new'], { queryParams: this.trainId ? { trainId: this.trainId } : {} });
  }

  remove(tp: TrainingParticipant) {
    return () => this.service.remove(tp.trainParticipantId);
  }
}
