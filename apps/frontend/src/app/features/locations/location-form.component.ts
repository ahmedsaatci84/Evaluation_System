import { ChangeDetectionStrategy, Component, type OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocationsService } from '../../core/services/domain.services';
import { FormPageBase } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-location-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'location.edit' : 'location.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="form-label">{{ 'location.name' | t }} *</label>
      <input type="text" class="form-control" formControlName="locationName" maxlength="50" />
      @if (form.controls.locationName.touched && form.controls.locationName.invalid) {
        <small class="text-danger">{{ 'common.required' | t }}</small>
      }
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
export class LocationFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(LocationsService);
  protected readonly listUrl = '/locations';

  readonly form = this.fb.nonNullable.group({
    locationName: ['', [Validators.required, Validators.maxLength(50)]],
  });

  ngOnInit(): void {
    if (this.isEdit) {
      this.loadItem(this.service.get(this.id!), (l) => this.form.patchValue({ locationName: l.locationName ?? '' }));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const body = this.form.getRawValue();
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create(body));
  }
}
