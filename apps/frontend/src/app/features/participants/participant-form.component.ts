import { ChangeDetectionStrategy, Component, type OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ParticipantsService } from '../../core/services/domain.services';
import { FormPageBase, toNumberOrNull } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-participant-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'participant.edit' : 'participant.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label">{{ 'participant.id' | t }} *</label>
          <input type="number" class="form-control" formControlName="participantId" min="1" />
          @if (form.controls.participantId.touched && form.controls.participantId.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-8">
          <label class="form-label">{{ 'participant.name' | t }} *</label>
          <input type="text" class="form-control" formControlName="participantName" maxlength="35" />
          @if (form.controls.participantName.touched && form.controls.participantName.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.phone' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
          <input type="number" class="form-control" formControlName="participantPhone" min="1" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.email' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
          <input type="email" class="form-control" formControlName="participantEmail" maxlength="50" />
          @if (form.controls.participantEmail.touched && form.controls.participantEmail.invalid) {
            <small class="text-danger">{{ 'common.invalidEmail' | t }}</small>
          }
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
export class ParticipantFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ParticipantsService);
  protected readonly listUrl = '/participants';

  readonly form = this.fb.group({
    participantId: [null as number | null, [Validators.required, Validators.min(1)]],
    participantName: ['', [Validators.required, Validators.maxLength(35)]],
    participantPhone: [null as number | null],
    participantEmail: ['', [Validators.email, Validators.maxLength(50)]],
  });

  ngOnInit(): void {
    if (this.isEdit) {
      this.form.controls.participantId.disable();
      this.loadItem(this.service.get(this.id!), (p) => this.form.patchValue({ ...p, participantEmail: p.participantEmail ?? '' }));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      participantName: v.participantName ?? '',
      participantPhone: toNumberOrNull(v.participantPhone),
      participantEmail: v.participantEmail?.trim() || null,
    };
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create({ ...body, participantId: Number(v.participantId) }));
  }
}
