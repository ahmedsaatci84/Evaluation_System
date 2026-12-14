import { ChangeDetectionStrategy, Component, type OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { User, UserRole } from '../../core/models/auth.models';
import { AuthService } from '../../core/services/auth.service';
import { UsersService } from '../../core/services/domain.services';
import { FormPageBase } from '../../shared/utils/form-page.base';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'users.edit' : 'users.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label">{{ 'auth.username' | t }} *</label>
          <input type="text" class="form-control" formControlName="username" maxlength="150" autocomplete="off" />
          @if (form.controls.username.touched && form.controls.username.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.email' | t }} *</label>
          <input type="email" class="form-control" formControlName="email" maxlength="254" autocomplete="off" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <small class="text-danger">{{ 'common.invalidEmail' | t }}</small>
          }
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'auth.firstName' | t }}</label>
          <input type="text" class="form-control" formControlName="firstName" maxlength="150" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'auth.lastName' | t }}</label>
          <input type="text" class="form-control" formControlName="lastName" maxlength="150" />
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'common.phone' | t }}</label>
          <input type="tel" class="form-control" formControlName="phone" maxlength="20" />
        </div>
        <div class="col-md-3">
          <label class="form-label">{{ 'users.role' | t }}</label>
          <select class="form-select" formControlName="role">
            <option value="admin">{{ 'users.roleAdmin' | t }}</option>
            <option value="user">{{ 'users.roleUser' | t }}</option>
            <option value="guest">{{ 'users.roleGuest' | t }}</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label">{{ 'auth.language' | t }}</label>
          <select class="form-select" formControlName="language">
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label">{{ 'auth.password' | t }} {{ isEdit ? '' : '*' }}</label>
          <input type="password" class="form-control" formControlName="password" autocomplete="new-password" />
          <small class="text-app-muted">{{ (isEdit ? 'users.passwordKeep' : 'auth.passwordHint') | t }}</small>
        </div>
        <div class="col-md-6 d-flex align-items-end">
          <div class="form-check form-switch mb-2">
            <input class="form-check-input" type="checkbox" role="switch" id="userActive" formControlName="isActive" />
            <label class="form-check-label" for="userActive">{{ 'users.active' | t }}</label>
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
export class UserFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(UsersService);
  private readonly auth = inject(AuthService);
  protected readonly listUrl = '/users';
  readonly isSelf = this.isEdit && Number(this.id) === this.auth.user()?.id;

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150), Validators.pattern(/^[\w.@+-]+$/)]],
    email: ['', [Validators.required, Validators.email]],
    firstName: [''],
    lastName: [''],
    phone: [''],
    role: ['user' as UserRole],
    language: ['en'],
    password: ['', this.isEdit ? [Validators.minLength(6)] : [Validators.required, Validators.minLength(6)]],
    isActive: [true],
  });

  ngOnInit(): void {
    if (this.isEdit) {
      this.form.controls.username.disable();
      // Admins cannot deactivate their own account.
      if (this.isSelf) this.form.controls.isActive.disable();
      this.loadItem(this.service.get(this.id!), (u: User) =>
        this.form.patchValue({
          username: u.username,
          email: u.email,
          firstName: u.firstName ?? '',
          lastName: u.lastName ?? '',
          phone: u.phone ?? '',
          role: u.role,
          language: u.language || 'en',
          isActive: u.isActive,
        }),
      );
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const common = { email: v.email, firstName: v.firstName, lastName: v.lastName, role: v.role, language: v.language };
    if (this.isEdit) {
      const body: Record<string, unknown> = { ...common, phone: v.phone || null, isActive: v.isActive };
      if (v.password) body['password'] = v.password;
      this.save(this.service.update(this.id!, body as Partial<User>));
    } else {
      const body = { ...common, username: v.username, password: v.password, phone: v.phone || undefined };
      this.save(this.service.create(body as unknown as Partial<User>));
    }
  }
}
