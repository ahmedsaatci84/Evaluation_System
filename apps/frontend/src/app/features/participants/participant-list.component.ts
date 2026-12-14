import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { Participant } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { ParticipantsService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-participant-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-people"
      title="participant.title"
      subtitle="participant.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'participant.add' : null"
      searchPlaceholder="participant.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/participants/new')"
    />

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('participantId')">{{ 'participant.id' | t }} <i class="bi {{ sortIcon('participantId') }}"></i></th>
              <th class="sortable" (click)="toggleSort('participantName')">{{ 'participant.name' | t }} <i class="bi {{ sortIcon('participantName') }}"></i></th>
              <th>{{ 'common.phone' | t }}</th>
              <th class="sortable" (click)="toggleSort('participantEmail')">{{ 'common.email' | t }} <i class="bi {{ sortIcon('participantEmail') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (p of data()?.items ?? []; track p.participantId) {
              <tr>
                <td class="fw-semibold">{{ p.participantId }}</td>
                <td>{{ p.participantName }}</td>
                <td>{{ p.participantPhone ?? ('common.na' | t) }}</td>
                <td>
                  @if (p.participantEmail) {
                    <a [href]="'mailto:' + p.participantEmail">{{ p.participantEmail }}</a>
                  } @else {
                    <span class="text-app-muted">{{ 'common.na' | t }}</span>
                  }
                </td>
                <td class="text-end text-nowrap">
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/participants', p.participantId, 'edit']" [title]="'common.edit' | t">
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
                <td colspan="5" class="text-center text-app-muted py-4">{{ (loading() ? 'app.loading' : 'common.noResults') | t }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-pagination [data]="data()" (pageChange)="onPage($event)" />
  `,
})
export class ParticipantListComponent extends ListPageBase<Participant> {
  private readonly service = inject(ParticipantsService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  remove(p: Participant) {
    return () => this.service.remove(p.participantId);
  }
}
