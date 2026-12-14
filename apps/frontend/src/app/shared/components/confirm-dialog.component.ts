import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Simple confirm modal opened via NgbModal; resolves true on confirm. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-body p-4 text-center">
      <div class="confirm-icon"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i></div>
      <h5 class="modal-title fw-bold mb-2">{{ title || ('confirm.deleteTitle' | t) }}</h5>
      <p class="text-app-muted mb-4">{{ body || ('confirm.deleteBody' | t) }}</p>
      <div class="d-flex gap-2 justify-content-center">
        <button type="button" class="btn btn-outline-secondary px-4" (click)="modal.dismiss()">{{ 'common.cancel' | t }}</button>
        <button type="button" class="btn btn-danger px-4" (click)="modal.close(true)">{{ 'common.confirm' | t }}</button>
      </div>
    </div>
  `,
  styles: [
    `
      .confirm-icon {
        width: 56px;
        height: 56px;
        margin: 0 auto 1rem;
        border-radius: 18px;
        display: grid;
        place-items: center;
        font-size: 1.4rem;
        color: var(--palette-amber);
        background: rgba(217, 119, 6, 0.14);
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly modal = inject(NgbActiveModal);
  title = '';
  body = '';
}
