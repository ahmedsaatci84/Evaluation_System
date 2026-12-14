import { ChangeDetectionStrategy, Component, type OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { Course, LocationItem, Professor } from '../../core/models/domain.models';
import { CoursesService, LocationsService, ProfessorsService, TrainingSessionsService } from '../../core/services/domain.services';
import { FormPageBase, toDateInput, toNumberOrNull } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-training-session-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'training.edit' : 'training.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label">{{ 'training.course' | t }}</label>
          <select class="form-select" formControlName="courseId" (change)="onCourseChange()">
            <option [ngValue]="null">{{ 'common.select' | t }}</option>
            @for (c of courses(); track c.cid) {
              <option [ngValue]="c.cid">{{ c.courseCode ? c.courseCode + ' - ' : '' }}{{ c.courseName }}</option>
            }
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'training.professor' | t }}</label>
          <select class="form-select" formControlName="professorId">
            <option [ngValue]="null">{{ 'common.select' | t }}</option>
            @for (p of professors(); track p.profId) {
              <option [ngValue]="p.profId">{{ p.profName }}</option>
            }
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'training.location' | t }}</label>
          <select class="form-select" formControlName="locationId">
            <option [ngValue]="null">{{ 'common.select' | t }}</option>
            @for (l of locations(); track l.id) {
              <option [ngValue]="l.id">{{ l.locationName }}</option>
            }
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'training.date' | t }}</label>
          <input type="date" class="form-control" formControlName="trainDate" />
        </div>
        <div class="col-12">
          <div class="form-check form-switch">
            <input class="form-check-input" type="checkbox" role="switch" id="isActive" formControlName="isActive" />
            <label class="form-check-label" for="isActive">{{ 'common.active' | t }}</label>
          </div>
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
export class TrainingSessionFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(TrainingSessionsService);
  private readonly coursesService = inject(CoursesService);
  private readonly professorsService = inject(ProfessorsService);
  private readonly locationsService = inject(LocationsService);
  protected readonly listUrl = '/training-sessions';

  readonly courses = signal<Course[]>([]);
  readonly professors = signal<Professor[]>([]);
  readonly locations = signal<LocationItem[]>([]);

  readonly form = this.fb.group({
    courseId: [null as number | null],
    professorId: [null as number | null],
    locationId: [null as number | null],
    trainDate: [''],
    isActive: [true],
  });

  ngOnInit(): void {
    this.coursesService.options().subscribe((list) => this.courses.set(list));
    this.professorsService.options().subscribe((list) => this.professors.set(list));
    this.locationsService.options().subscribe((list) => this.locations.set(list));
    if (this.isEdit) {
      this.loadItem(this.service.get(this.id!), (s) =>
        this.form.patchValue({
          courseId: s.courseId,
          professorId: s.professorId,
          locationId: s.locationId,
          trainDate: toDateInput(s.trainDate),
          isActive: s.isActive ?? true,
        }),
      );
    }
  }

  /** Picking a course pre-fills its professor when none is chosen yet. */
  onCourseChange(): void {
    const course = this.courses().find((c) => c.cid === this.form.controls.courseId.value);
    if (course?.profId && !this.form.controls.professorId.value) {
      this.form.controls.professorId.setValue(course.profId);
    }
  }

  submit(): void {
    const v = this.form.getRawValue();
    const body = {
      courseId: toNumberOrNull(v.courseId),
      professorId: toNumberOrNull(v.professorId),
      locationId: toNumberOrNull(v.locationId),
      trainDate: v.trainDate || null,
      isActive: !!v.isActive,
    };
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create(body));
  }
}
