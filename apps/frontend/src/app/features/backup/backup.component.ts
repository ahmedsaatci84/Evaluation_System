import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { type BackupOverview, BackupService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { saveBlob } from '../../shared/utils/file-download';

@Component({
  selector: 'app-backup',
  standalone: true,
  imports: [DatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div>
        <h1 class="page-title h4 mb-0"><i class="bi bi-database-check"></i> {{ 'backup.title' | t }}</h1>
        <p class="text-app-muted mb-0">{{ 'backup.subtitle' | t }}</p>
      </div>
      <button class="btn btn-app-accent d-inline-flex align-items-center gap-2" [disabled]="busy()" (click)="create()">
        @if (busy() === 'create') {
          <span class="spinner-border spinner-border-sm"></span> {{ 'backup.creating' | t }}
        } @else {
          <i class="bi bi-plus-circle"></i> {{ 'backup.create' | t }}
        }
      </button>
    </div>

    @if (busy() === 'restore') {
      <div class="alert alert-warning d-flex align-items-center gap-2">
        <span class="spinner-border spinner-border-sm"></span> {{ 'backup.restoring' | t }}
      </div>
    }

    @if (overview(); as o) {
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-xl-3">
          <div class="app-card stat-tile h-100">
            <span class="stat-icon"><i class="bi bi-archive"></i></span>
            <div>
              <div class="stat-value">{{ o.totalBackups }}</div>
              <div class="stat-label">{{ 'backup.totalBackups' | t }}</div>
            </div>
          </div>
        </div>
        <div class="col-sm-6 col-xl-3">
          <div class="app-card stat-tile h-100">
            <span class="stat-icon accent"><i class="bi bi-hdd"></i></span>
            <div>
              <div class="stat-value">{{ o.totalSize }}</div>
              <div class="stat-label">{{ 'backup.totalSize' | t }}</div>
            </div>
          </div>
        </div>
        <div class="col-sm-6 col-xl-3">
          <div class="app-card stat-tile h-100">
            <span class="stat-icon sky"><i class="bi bi-database"></i></span>
            <div class="min-w-0">
              <div class="fw-bold text-truncate">{{ o.dbInfo.engine }}</div>
              <div class="stat-label">{{ 'backup.engine' | t }}</div>
            </div>
          </div>
        </div>
        <div class="col-sm-6 col-xl-3">
          <div class="app-card stat-tile h-100">
            <span class="stat-icon sand"><i class="bi bi-tag"></i></span>
            <div class="min-w-0">
              <div class="fw-bold text-truncate">{{ o.dbInfo.name }}</div>
              <div class="stat-label">{{ 'backup.dbName' | t }}</div>
            </div>
          </div>
        </div>
      </div>

      <section class="app-card">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 pb-0">
          <h2 class="h6 fw-bold mb-0">{{ 'backup.recent' | t }}</h2>
          <small class="text-app-muted"><i class="bi bi-folder2"></i> {{ 'backup.folder' | t }}: <code>{{ o.backupDir }}</code></small>
        </div>
        <div class="table-responsive p-3">
          <table class="table table-hover app-table">
            <thead>
              <tr>
                <th>{{ 'backup.fileName' | t }}</th>
                <th>{{ 'backup.size' | t }}</th>
                <th>{{ 'backup.created' | t }}</th>
                <th class="text-end">{{ 'common.actions' | t }}</th>
              </tr>
            </thead>
            <tbody>
              @for (b of o.backups; track b.name) {
                <tr>
                  <td class="text-break"><i class="bi bi-file-earmark-zip text-app-muted me-1"></i> {{ b.name }}</td>
                  <td class="text-nowrap">{{ b.sizeFormatted }}</td>
                  <td class="text-nowrap">{{ b.created | date: 'yyyy-MM-dd HH:mm' }}</td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary me-1" [title]="'common.download' | t" [disabled]="!!busy()" (click)="download(b.name)">
                      <i class="bi bi-download"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-primary me-1" [title]="'common.restore' | t" [disabled]="!!busy()" (click)="restore(b.name)">
                      <i class="bi bi-arrow-counterclockwise"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" [title]="'common.delete' | t" [disabled]="!!busy()" (click)="remove(b.name)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="text-center text-app-muted py-4">{{ 'backup.empty' | t }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    } @else {
      <div class="text-center text-app-muted py-5"><span class="spinner-border spinner-border-sm me-2"></span>{{ 'app.loading' | t }}</div>
    }
  `,
  styles: [
    `
      .min-w-0 {
        min-width: 0;
      }
    `,
  ],
})
export class BackupComponent implements OnInit {
  private readonly service = inject(BackupService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly i18n = inject(TranslationService);

  readonly overview = signal<BackupOverview | null>(null);
  readonly busy = signal<'create' | 'restore' | 'delete' | 'download' | null>(null);

  ngOnInit(): void {
    this.refresh();
  }

  create(): void {
    this.busy.set('create');
    this.service.create().subscribe({
      next: (res) => {
        this.busy.set(null);
        this.toast.success(res.message);
        this.refresh();
      },
      error: () => this.busy.set(null),
    });
  }

  download(name: string): void {
    this.busy.set('download');
    this.service.download(name).subscribe({
      next: (blob) => {
        this.busy.set(null);
        saveBlob(blob, name);
      },
      error: () => this.busy.set(null),
    });
  }

  async restore(name: string): Promise<void> {
    const ok = await this.confirm.confirm({ title: this.i18n.translate('common.restore'), body: this.i18n.translate('backup.restoreConfirm') });
    if (!ok) return;
    this.busy.set('restore');
    this.service.restore(name).subscribe({
      next: (res) => {
        this.busy.set(null);
        this.toast.success(res.message);
        this.refresh();
      },
      error: () => this.busy.set(null),
    });
  }

  async remove(name: string): Promise<void> {
    if (!(await this.confirm.confirm({ body: this.i18n.translate('backup.deleteConfirm') }))) return;
    this.busy.set('delete');
    this.service.remove(name).subscribe({
      next: (res) => {
        this.busy.set(null);
        this.toast.success(res.message);
        this.refresh();
      },
      error: () => this.busy.set(null),
    });
  }

  private refresh(): void {
    this.service.overview().subscribe((o) => this.overview.set(o));
  }
}
