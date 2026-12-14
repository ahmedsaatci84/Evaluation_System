import { ChangeDetectionStrategy, Component, type OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ContactsService } from '../../core/services/domain.services';
import { FormPageBase } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-contact-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ 'contact.edit' | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label">{{ 'common.name' | t }} *</label>
          <input type="text" class="form-control" formControlName="name" maxlength="100" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.email' | t }} *</label>
          <input type="email" class="form-control" formControlName="email" maxlength="254" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.phone' | t }}</label>
          <input type="tel" class="form-control" formControlName="phone" maxlength="20" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'contact.subject' | t }} *</label>
          <input type="text" class="form-control" formControlName="subject" maxlength="200" />
        </div>
        <div class="col-12">
          <label class="form-label">{{ 'contact.message' | t }} *</label>
          <textarea class="form-control" rows="6" formControlName="message" maxlength="5000"></textarea>
        </div>
        <div class="col-12">
          <div class="form-check form-switch">
            <input class="form-check-input" type="checkbox" role="switch" id="isRead" formControlName="isRead" />
            <label class="form-check-label" for="isRead">{{ 'contact.read' | t }}</label>
          </div>
        </div>
      </div>
      @if (form.touched && form.invalid) {
        <small class="text-danger d-block mt-2">{{ 'common.required' | t }}</small>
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
export class ContactFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ContactsService);
  protected readonly listUrl = '/contacts';

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    subject: ['', [Validators.required, Validators.maxLength(200)]],
    message: ['', [Validators.required, Validators.maxLength(5000)]],
    isRead: [false],
  });

  ngOnInit(): void {
    this.loadItem(this.service.get(this.id!), (c) => this.form.patchValue({ ...c, phone: c.phone ?? '' }));
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save(this.service.update(this.id!, { ...v, phone: v.phone || null }));
  }
}
