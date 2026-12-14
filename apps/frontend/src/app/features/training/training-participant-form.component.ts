import { ChangeDetectionStrategy, Component, type OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime } from 'rxjs';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ParticipantOption, TrainingSession } from '../../core/models/domain.models';
import { TrainingParticipantsService, TrainingSessionsService } from '../../core/services/domain.services';
import { FormPageBase, toDateInput } from '../../shared/utils/form-page.base';
import { sessionLabel } from '../../shared/utils/labels';

@Component({
  selector: 'app-training-participant-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'enrolment.edit' : 'enrolment.add') | t }}</h1>
    </div>
    <form class="app-card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-12">
          <label class="form-label">{{ 'enrolment.session' | t }} *</label>
          <select class="form-select" formControlName="trainId" (change)="loadParticipants()">
            <option [ngValue]="null">{{ 'common.select' | t }}</option>
            @for (s of sessions(); track s.trainId) {
              <option [ngValue]="s.trainId">{{ label(s) }}</option>
            }
          </select>
          @if (form.controls.trainId.touched && form.controls.trainId.invalid) {
            <small class="text-danger">{{ 'common.required' | t }}</small>
          }
        </div>

        <div class="col-12">
          <label class="form-label">{{ 'enrolment.participant' | t }} *</label>
          @if (!form.controls.trainId.value) {
            <div class="form-control text-app-muted">{{ 'enrolment.selectSessionFirst' | t }}</div>
          } @else {
            <input
              type="search"
              class="form-control form-control-sm mb-2"
              [placeholder]="'enrolment.searchParticipant' | t"
              (input)="filter$.next($any($event.target).value)"
            />
            <select class="form-select" formControlName="participantId" size="8">
              @for (p of participants(); track p.id) {
                <option [ngValue]="p.id">{{ p.id }} — {{ p.name }}</option>
              }
            </select>
            @if (!loadingParticipants() && participants().length === 0) {
              <small class="text-app-muted">{{ 'enrolment.noAvailable' | t }}</small>
            }
          }
          @if (form.controls.participantId.touched && form.controls.participantId.invalid) {
            <small class="text-danger d-block">{{ 'common.required' | t }}</small>
          }
        </div>

        <div class="col-md-6">
          <label class="form-label">{{ 'enrolment.evaluationDate' | t }}</label>
          <input type="date" class="form-control" formControlName="evaluationDate" />
        </div>
        <div class="col-md-6 d-flex align-items-end">
          <div class="form-check form-switch mb-2">
            <input class="form-check-input" type="checkbox" role="switch" id="tpActive" formControlName="isActive" />
            <label class="form-check-label" for="tpActive">{{ 'common.active' | t }}</label>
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
export class TrainingParticipantFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(TrainingParticipantsService);
  private readonly sessionsService = inject(TrainingSessionsService);
  protected readonly listUrl = '/training-participants';

  readonly sessions = signal<TrainingSession[]>([]);
  readonly participants = signal<ParticipantOption[]>([]);
  readonly loadingParticipants = signal(false);
  readonly filter$ = new Subject<string>();
  private filterText = '';
  readonly label = sessionLabel;

  readonly form = this.fb.group({
    trainId: [null as number | null, Validators.required],
    participantId: [null as number | null, Validators.required],
    evaluationDate: [''],
    isActive: [true],
  });

  constructor() {
    super();
    this.filter$.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((text) => {
      this.filterText = text;
      this.loadParticipants(false);
    });
  }

  ngOnInit(): void {
    this.sessionsService.options().subscribe((list) => this.sessions.set(list));
    if (this.isEdit) {
      this.loadItem(this.service.get(this.id!), (tp) => {
        this.form.patchValue({
          trainId: tp.trainId,
          participantId: tp.participantId,
          evaluationDate: toDateInput(tp.evaluationDate),
          isActive: tp.isActive ?? true,
        });
        this.loadParticipants(false);
      });
    } else {
      const preset = Number(this.route.snapshot.queryParamMap.get('trainId'));
      if (preset) {
        this.form.patchValue({ trainId: preset });
        this.loadParticipants();
      }
    }
  }

  /** Session changed (or filter typed): reload who can still be enrolled. */
  loadParticipants(resetSelection = true): void {
    const trainId = this.form.controls.trainId.value;
    if (resetSelection) this.form.controls.participantId.setValue(null);
    if (!trainId) {
      this.participants.set([]);
      return;
    }
    this.loadingParticipants.set(true);
    this.sessionsService
      .availableParticipants(trainId, this.isEdit ? Number(this.id) : undefined, this.filterText || undefined)
      .subscribe({
        next: (list) => {
          this.participants.set(list);
          this.loadingParticipants.set(false);
        },
        error: () => this.loadingParticipants.set(false),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      trainId: Number(v.trainId),
      participantId: Number(v.participantId),
      evaluationDate: v.evaluationDate || null,
      isActive: !!v.isActive,
    };
    this.save(this.isEdit ? this.service.update(this.id!, body) : this.service.create(body));
  }
}
