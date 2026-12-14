import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ListQuery } from '../../core/models/common.models';
import type { Course } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { CoursesService } from '../../core/services/domain.services';
import { ListPageHeaderComponent } from '../../shared/components/list-page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { ListPageBase } from '../../shared/utils/list-page.base';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ListPageHeaderComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page-header
      icon="bi-book"
      title="course.title"
      subtitle="course.subtitle"
      [addLabel]="auth.permissions()?.canCreate ? 'course.add' : null"
      searchPlaceholder="course.searchPlaceholder"
      [search]="search()"
      (searchChange)="onSearch($event)"
      (add)="router.navigateByUrl('/courses/new')"
    />

    <div class="app-card">
      <div class="table-responsive">
        <table class="table table-hover app-table">
          <thead>
            <tr>
              <th class="sortable" (click)="toggleSort('cid')">{{ 'common.id' | t }} <i class="bi {{ sortIcon('cid') }}"></i></th>
              <th class="sortable" (click)="toggleSort('courseCode')">{{ 'course.code' | t }} <i class="bi {{ sortIcon('courseCode') }}"></i></th>
              <th class="sortable" (click)="toggleSort('courseName')">{{ 'course.name' | t }} <i class="bi {{ sortIcon('courseName') }}"></i></th>
              <th class="sortable" (click)="toggleSort('professor')">{{ 'course.professor' | t }} <i class="bi {{ sortIcon('professor') }}"></i></th>
              <th class="text-end">{{ 'common.actions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (c of data()?.items ?? []; track c.cid) {
              <tr>
                <td class="fw-semibold">{{ c.cid }}</td>
                <td>
                  @if (c.courseCode) {
                    <span class="pill pill-warn">{{ c.courseCode }}</span>
                  } @else {
                    <span class="text-app-muted">{{ 'common.na' | t }}</span>
                  }
                </td>
                <td>{{ c.courseName ?? ('common.na' | t) }}</td>
                <td>{{ c.prof?.profName ?? ('common.na' | t) }}</td>
                <td class="text-end text-nowrap">
                  <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/courses', c.cid, 'edit']" [title]="'common.edit' | t">
                    <i class="bi bi-pencil"></i>
                  </a>
                  @if (auth.permissions()?.canDelete) {
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" (click)="confirmDelete(remove(c))">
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
export class CourseListComponent extends ListPageBase<Course> {
  private readonly service = inject(CoursesService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);

  protected fetch(query: ListQuery) {
    return this.service.list(query);
  }

  remove(c: Course) {
    return () => this.service.remove(c.cid);
  }
}
