import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { AuthService } from '../../core/services/auth.service';
import { ContactsService } from '../../core/services/domain.services';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';

export const CONTACT_SUBJECTS = ['general', 'support', 'feedback', 'bug', 'feature'] as const;
export const SUBJECT_KEYS: Record<string, string> = {
  general: 'contact.subjectGeneral',
  support: 'contact.subjectSupport',
  feedback: 'contact.subjectFeedback',
  bug: 'contact.subjectBug',
  feature: 'contact.subjectFeature',
};

/** Public "Contact us" page — reachable without logging in. */
@Component({
  selector: 'app-contact-public',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../auth/auth.scss',
  template: `
    <div class="auth-wrap">
      <div class="auth-top">
        <a class="brand-mark" [routerLink]="auth.isAuthenticated() ? '/dashboard/home' : '/login'">
          <span class="brand-logo"><i class="bi bi-mortarboard-fill" aria-hidden="true"></i></span>
          <span>{{ 'app.title' | t }}</span>
        </a>
        <div class="auth-top-controls">
          <button type="button" class="icon-btn on-dark" (click)="i18n.toggle()" [attr.aria-label]="'ui.switchLanguage' | t">
            <i class="bi bi-translate" aria-hidden="true"></i>
            <span>{{ i18n.lang() === 'en' ? 'العربية' : 'EN' }}</span>
          </button>
          <button type="button" class="icon-btn on-dark" (click)="theme.toggle()" [attr.aria-label]="'ui.toggleTheme' | t">
            <i class="bi bi-circle-half" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="auth-card auth-wide app-card">
        @if (sent()) {
          <div class="auth-icon"><i class="bi bi-check2-circle" aria-hidden="true"></i></div>
          <h1 class="auth-title">{{ 'contact.sentTitle' | t }}</h1>
          <p class="auth-sub">{{ sentMessage() }}</p>
          <div class="d-flex flex-wrap justify-content-center gap-2">
            <button class="btn btn-app-primary" (click)="reset()">{{ 'contact.sendAnother' | t }}</button>
            <a class="btn btn-outline-secondary" [routerLink]="auth.isAuthenticated() ? '/dashboard/home' : '/login'">{{ 'contact.backToApp' | t }}</a>
          </div>
        } @else {
          <div class="auth-icon warm"><i class="bi bi-envelope-paper-fill" aria-hidden="true"></i></div>
          <h1 class="auth-title">{{ 'contact.title' | t }}</h1>
          <p class="auth-sub">{{ 'contact.subtitle' | t }}</p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">{{ 'contact.yourName' | t }} *</label>
                <input type="text" class="form-control" formControlName="name" maxlength="100" autocomplete="name" />
              </div>
              <div class="col-md-6">
                <label class="form-label">{{ 'common.email' | t }} *</label>
                <input type="email" class="form-control" formControlName="email" maxlength="254" autocomplete="email" />
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <small class="text-danger">{{ 'common.invalidEmail' | t }}</small>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">{{ 'common.phone' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
                <input type="tel" class="form-control" formControlName="phone" maxlength="20" autocomplete="tel" />
              </div>
              <div class="col-md-6">
                <label class="form-label">{{ 'contact.subject' | t }} *</label>
                <select class="form-select" formControlName="subject">
                  <option value="">{{ 'contact.selectSubject' | t }}</option>
                  @for (s of subjects; track s) {
                    <option [value]="s">{{ subjectKeys[s] | t }}</option>
                  }
                </select>
              </div>
              <div class="col-12">
                <label class="form-label">{{ 'contact.message' | t }} *</label>
                <textarea class="form-control" rows="5" formControlName="message" maxlength="5000"></textarea>
              </div>
            </div>
            @if (form.touched && form.invalid) {
              <small class="text-danger d-block mt-2">{{ 'common.required' | t }}</small>
            }
            <button type="submit" class="btn btn-app-accent btn-lg w-100 mt-4 d-inline-flex align-items-center justify-content-center gap-2" [disabled]="sending()">
              @if (sending()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              } @else {
                <i class="bi bi-send" aria-hidden="true"></i>
              }
              {{ 'contact.send' | t }}
            </button>
          </form>

          <p class="auth-foot">
            <a [routerLink]="auth.isAuthenticated() ? '/dashboard/home' : '/login'">{{ 'contact.backToApp' | t }}</a>
          </p>
        }
      </div>
    </div>
  `,
})
export class ContactPublicComponent {
  private readonly fb = inject(FormBuilder);
  private readonly contacts = inject(ContactsService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);
  readonly theme = inject(ThemeService);

  readonly subjects = CONTACT_SUBJECTS;
  readonly subjectKeys = SUBJECT_KEYS;
  readonly sending = signal(false);
  readonly sent = signal(false);
  readonly sentMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    name: [this.auth.user()?.fullName ?? '', [Validators.required, Validators.maxLength(100)]],
    email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]],
    phone: [''],
    subject: ['', Validators.required],
    message: ['', [Validators.required, Validators.maxLength(5000)]],
  });

  submit(): void {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    const v = this.form.getRawValue();
    this.contacts.createPublic({ ...v, subject: this.i18n.translate(SUBJECT_KEYS[v.subject] ?? v.subject), phone: v.phone || null }).subscribe({
      next: (res) => {
        this.sending.set(false);
        this.sentMessage.set(res.message);
        this.sent.set(true);
        this.toast.success(res.message);
      },
      error: () => this.sending.set(false),
    });
  }

  reset(): void {
    this.form.reset();
    this.sent.set(false);
  }
}
