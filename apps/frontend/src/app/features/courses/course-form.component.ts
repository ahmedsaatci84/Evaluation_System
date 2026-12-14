import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { Professor } from '../../core/models/domain.models';
import { CoursesService, ProfessorsService } from '../../core/services/domain.services';
import { SearchableSelectComponent, type SelectOption } from '../../shared/components/searchable-select.component';
import { FormPageBase, toNumberOrNull } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, SearchableSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'course.edit' : 'course.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label">{{ 'course.code' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
          <input type="text" class="form-control" formControlName="courseCode" maxlength="50" />
        </div>
        <div class="col-md-8">
          <label class="form-label">{{ 'course.name' | t }} *</label>
          <input type="text" class="form-control" formControlName="courseName" maxlength="50" />
          @if (form.controls.courseName.touched && form.controls.courseName.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-8">
          <label class="form-label" for="courseProfId">{{ 'course.professor' | t }}</label>
          <app-searchable-select
            inputId="courseProfId"
            formControlName="profId"
            [options]="professorOptions()"
            [noneLabel]="'common.none' | t"
            [searchPlaceholder]="'course.searchProfessor' | t"
            [noResultsLabel]="'common.noResults' | t"
          />
        </div>
      </div>
      <div class="d-flex gap-2 mt-4">
        <button type="submit" class="btn btn-app-primary" [disabled]="saving() || loadingItem()">
          @if (saving()) {
            <span class="spinner-border spinner-border-sm me-1"></span>
          }
          {{ 'common.save' | t }}
        </button>
        <button type="button" class="btn btn-outline-secondary" (click)="back()">{{ 'common.cancel' | t }}</button>
      </div>
    </form>
  `,
})
export class CourseFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CoursesService);
  private readonly professorsService = inject(ProfessorsService);
  protected readonly listUrl = '/courses';

  readonly professors = signal<Professor[]>([]);
  readonly professorOptions = computed<SelectOption<number>[]>(() =>
    this.professors().map((p) => ({ value: p.profId, label: `${p.profName ?? ''} (${p.profId})` })),
  );
  readonly form = this.fb.group({
    courseCode: [''],
    courseName: ['', [Validators.required, Validators.maxLength(50)]],
    profId: [null as number | null],
  });

  ngOnInit(): void {
    this.professorsService.options().subscribe((list) => this.professors.set(list));
    if (this.isEdit) {
      this.loadItem(this.service.get(this.id!), (c) =>
        this.form.patchValue({ courseCode: c.courseCode ?? '', courseName: c.courseName ?? '', profId: c.profId }),
      );
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = { courseCode: v.courseCode?.trim() || null, courseName: v.courseName ?? '', profId: toNumberOrNull(v.profId) };
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create(body));
  }
}
