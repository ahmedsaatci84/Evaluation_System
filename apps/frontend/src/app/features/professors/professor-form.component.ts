import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, type OnInit, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ParticipantsService, ProfessorsService } from '../../core/services/domain.services';
import { FormPageBase, toNumberOrNull } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-professor-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'professor.edit' : 'professor.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label">{{ 'professor.id' | t }} *</label>
          <input type="number" class="form-control" formControlName="profId" min="1" />
          @if (form.controls.profId.touched && form.controls.profId.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-8">
          <label class="form-label">{{ 'professor.name' | t }} *</label>
          <input #nameInput type="text" class="form-control" formControlName="profName" maxlength="50" />
          @if (form.controls.profName.touched && form.controls.profName.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'professor.phone' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
          <input type="number" class="form-control" formControlName="profPhone" min="1" />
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
export class ProfessorFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProfessorsService);
  private readonly participants = inject(ParticipantsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  protected readonly listUrl = '/professors';

  readonly form = this.fb.group({
    profId: [null as number | null, [Validators.required, Validators.min(1)]],
    profName: ['', [Validators.required, Validators.maxLength(50)]],
    profPhone: [null as number | null],
  });

  ngOnInit(): void {
    if (this.isEdit) {
      this.form.controls.profId.disable();
      this.loadItem(this.service.get(this.id!), (p) => this.form.patchValue(p));
      return;
    }
    this.watchProfIdForParticipantMatch();
  }

  /**
   * On the create page, once a 6-digit ID is entered, look it up in `participants`:
   * a match fills the name; no match moves the cursor to the name field.
   */
  private watchProfIdForParticipantMatch(): void {
    this.form.controls.profId.valueChanges
      .pipe(
        map((v) => (v == null ? '' : String(v).trim())),
        debounceTime(300),
        distinctUntilChanged(),
        filter((id) => /^\d{6}$/.test(id)),
        switchMap((id) =>
          this.participants.get(id).pipe(
            map((p) => p.participantName),
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((name) => {
        if (name) {
          this.form.controls.profName.setValue(name.slice(0, 50));
          this.form.controls.profName.markAsTouched();
        } else {
          this.nameInput()?.nativeElement.focus();
        }
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = { profName: v.profName ?? '', profPhone: toNumberOrNull(v.profPhone) };
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create({ ...body, profId: Number(v.profId) }));
  }
}
