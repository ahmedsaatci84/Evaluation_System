import { Injectable, inject } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmDialogComponent } from './confirm-dialog.component';

/** Opens the confirm dialog and resolves to true/false. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly modalService = inject(NgbModal);

  async confirm(options?: { title?: string; body?: string }): Promise<boolean> {
    const ref = this.modalService.open(ConfirmDialogComponent, { centered: true });
    ref.componentInstance.title = options?.title ?? '';
    ref.componentInstance.body = options?.body ?? '';
    try {
      return (await ref.result) === true;
    } catch {
      return false;
    }
  }
}
