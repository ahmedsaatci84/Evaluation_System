import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { Evaluation, EvaluationQuestion, ParticipantOption, TrainingSession } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { EvaluationsService, TrainingSessionsService } from '../../core/services/domain.services';
import { FormPageBase } from '../../shared/utils/form-page.base';
import { sessionLabel } from '../../shared/utils/labels';

@Component({
  selector: 'app-evaluation-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <button type="button" class="icon-btn" (click)="back()" [attr.aria-label]="'common.back' | t"><i class="bi bi-arrow-left flip-x" aria-hidden="true"></i></button>
      <h1 class="page-title h4 mb-0">{{ (isEdit ? 'evaluation.edit' : 'evaluation.add') | t }}</h1>
    </div>

    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="app-card p-4 mb-3">
        <div class="form-section-title"><i class="bi bi-calendar-event"></i> {{ 'evaluation.sessionDetails' | t }}</div>
        <div class="row g-3">
          <div class="col-md-7">
            <label class="form-label">{{ 'evaluation.selectSession' | t }} *</label>
            <select class="form-select" formControlName="trainId" (change)="onSessionChange()">
              <option [ngValue]="null">{{ 'common.select' | t }}</option>
              @for (s of sessions(); track s.trainId) {
                <option [ngValue]="s.trainId">{{ label(s) }}</option>
              }
            </select>
          </div>
          <div class="col-md-5">
            <label class="form-label">{{ 'evaluation.selectParticipant' | t }} *</label>
            <select class="form-select" formControlName="participantId">
              <option [ngValue]="null">
                {{ (form.controls.trainId.value ? 'common.select' : 'evaluation.pickSessionFirst') | t }}
              </option>
              @for (p of participants(); track p.id) {
                <option [ngValue]="p.id">{{ p.name }} ({{ p.id }})</option>
              }
            </select>
            @if (form.controls.trainId.value && !loadingParticipants() && participants().length === 0) {
              <small class="text-app-muted">{{ 'evaluation.noParticipants' | t }}</small>
            }
          </div>
        </div>

        @if (selectedSession(); as s) {
          <div class="session-summary mt-3">
            <span><i class="bi bi-book"></i> {{ s.course?.courseName ?? ('common.na' | t) }}</span>
            <span><i class="bi bi-person-badge"></i> {{ s.professor?.profName ?? ('common.na' | t) }}</span>
            <span><i class="bi bi-geo-alt"></i> {{ s.location?.locationName ?? ('common.na' | t) }}</span>
            <span><i class="bi bi-calendar3"></i> {{ s.trainDate?.slice(0, 10) ?? ('common.na' | t) }}</span>
          </div>
        }
      </div>

      <div class="app-card p-4 mb-3">
        <div class="form-section-title d-flex justify-content-between">
          <span><i class="bi bi-star"></i> {{ 'evaluation.questions' | t }}</span>
          <span class="text-app-muted small">{{ answered() }} / {{ questions().length }}</span>
        </div>
        <div class="progress mb-4" style="height: 6px">
          <div class="progress-bar" [style.width.%]="questions().length ? (answered() / questions().length) * 100 : 0"></div>
        </div>

        @for (q of questions(); track q.key) {
          <div class="question" [class.missing]="showMissing() && !ratingControl(q.key).value">
            <div class="question-text" dir="rtl"><span class="q-num">{{ q.number }}</span> {{ q.text }}</div>
            <div class="rating" role="radiogroup" [attr.aria-label]="q.text">
              @for (n of scale(); track n) {
                <button
                  type="button"
                  class="rate-btn"
                  role="radio"
                  [attr.aria-checked]="ratingControl(q.key).value === n"
                  [class.selected]="ratingControl(q.key).value === n"
                  (click)="rate(q.key, n)"
                >
                  {{ n }}
                </button>
              }
            </div>
          </div>
        }
      </div>

      <div class="app-card p-4 mb-3">
        <label class="form-label">{{ 'evaluation.notes' | t }} <small class="text-app-muted">({{ 'common.optional' | t }})</small></label>
        <textarea class="form-control" rows="4" maxlength="500" formControlName="evQNotes"></textarea>
        <small class="text-app-muted">{{ 'evaluation.notesMax' | t }} · {{ form.controls.evQNotes.value?.length ?? 0 }}/500</small>
      </div>

      <div class="d-flex gap-2">
        <button type="submit" class="btn btn-app-accent px-4" [disabled]="saving() || loadingItem()">
          @if (saving()) {
            <span class="spinner-border spinner-border-sm me-1"></span>
          }
          {{ 'common.save' | t }}
        </button>
        <button type="button" class="btn btn-outline-secondary" (click)="back()">{{ 'common.cancel' | t }}</button>
      </div>
    </form>
  `,
  styles: [
    `
      .session-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1.5rem;
        padding: 0.85rem 1.1rem;
        border-radius: 14px;
        background: color-mix(in srgb, var(--palette-sand) 35%, transparent);
        border: 1px solid color-mix(in srgb, var(--palette-sand) 70%, transparent);
        font-size: 0.9rem;
      }
      .session-summary .bi {
        color: var(--palette-amber);
      }
      :host-context([data-theme='dark']) .session-summary {
        background: color-mix(in srgb, var(--palette-slate) 30%, transparent);
        border-color: var(--app-border);
      }
      .question {
        padding: 1.1rem 0;
        border-bottom: 1px solid var(--app-border);
      }
      .question:last-child {
        border-bottom: 0;
      }
      .question.missing .question-text {
        color: var(--palette-amber);
      }
      .question-text {
        margin-bottom: 0.6rem;
        font-weight: 500;
        text-align: right;
      }
      .q-num {
        display: inline-grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: var(--app-primary);
        color: var(--app-on-primary);
        font-size: 0.8rem;
        font-weight: 700;
        margin-inline-end: 0.4rem;
      }
      .rating {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        direction: ltr;
      }
      .rate-btn {
        min-width: 44px;
        height: 44px;
        border-radius: 999px;
        border: 1px solid var(--app-border-strong);
        background: var(--app-surface);
        color: var(--app-text);
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        transition:
          background-color 0.15s ease,
          color 0.15s ease,
          border-color 0.15s ease,
          transform 0.12s ease;
      }
      .rate-btn:hover {
        border-color: var(--palette-sky);
        background: var(--app-tint);
      }
      .rate-btn:active {
        transform: scale(0.94);
      }
      .rate-btn.selected {
        background: var(--palette-amber);
        border-color: var(--palette-amber);
        color: var(--palette-midnight);
        box-shadow: 0 6px 14px -6px rgba(217, 119, 6, 0.8);
      }
    `,
  ],
})
export class EvaluationFormComponent extends FormPageBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(EvaluationsService);
  private readonly sessionsService = inject(TrainingSessionsService);
  private readonly auth = inject(AuthService);

  /** Guests cannot open the evaluations list, so they return home after submitting. */
  protected get listUrl(): string {
    return this.auth.is('admin', 'user') ? '/evaluations' : '/dashboard/home';
  }

  readonly sessions = signal<TrainingSession[]>([]);
  readonly participants = signal<ParticipantOption[]>([]);
  readonly questions = signal<EvaluationQuestion[]>([]);
  readonly loadingParticipants = signal(false);
  readonly showMissing = signal(false);
  readonly ratingMin = signal(1);
  readonly ratingMax = signal(10);
  readonly scale = computed(() => {
    const out: number[] = [];
    for (let n = this.ratingMin(); n <= this.ratingMax(); n++) out.push(n);
    return out;
  });
  private readonly answeredCount = signal(0);
  readonly answered = this.answeredCount.asReadonly();
  private readonly selectedTrainId = signal<number | null>(null);
  readonly selectedSession = computed(() => this.sessions().find((s) => s.trainId === this.selectedTrainId()) ?? null);
  readonly label = sessionLabel;

  readonly form = this.fb.group({
    trainId: [null as number | null, Validators.required],
    participantId: [null as number | null, Validators.required],
    evQNotes: ['' as string | null, Validators.maxLength(500)],
  });
  private readonly ratings = new Map<string, FormControl<number | null>>();

  ngOnInit(): void {
    for (let i = 1; i <= 15; i++) this.addRating(`evQ${i}`);
    this.form.valueChanges.subscribe(() => this.countAnswered());

    this.service.questions().subscribe((res) => {
      this.ratingMin.set(res.ratingMin);
      this.ratingMax.set(res.ratingMax);
      for (const q of res.questions) this.addRating(q.key);
      this.questions.set(res.questions);
    });
    this.sessionsService.options().subscribe((list) => this.sessions.set(list));

    if (this.isEdit) {
      this.loadItem(this.service.get(this.id!), (e) => {
        this.form.patchValue({ trainId: e.trainId, participantId: e.participantId, evQNotes: e.evQNotes ?? '' });
        for (const [key, control] of this.ratings) {
          control.setValue((e as unknown as Record<string, number | null>)[key] ?? null);
        }
        this.selectedTrainId.set(e.trainId);
        this.loadParticipants(false);
      });
    }
  }

  ratingControl(key: string): FormControl<number | null> {
    return this.ratings.get(key) ?? this.addRating(key);
  }

  rate(key: string, value: number): void {
    this.ratingControl(key).setValue(value);
    this.ratingControl(key).markAsTouched();
  }

  onSessionChange(): void {
    this.selectedTrainId.set(this.form.controls.trainId.value);
    this.loadParticipants(true);
  }

  private loadParticipants(reset: boolean): void {
    const trainId = this.form.controls.trainId.value;
    if (reset) this.form.controls.participantId.setValue(null);
    if (!trainId) {
      this.participants.set([]);
      return;
    }
    this.loadingParticipants.set(true);
    this.sessionsService.participantsForEvaluation(trainId, this.isEdit ? Number(this.id) : undefined).subscribe({
      next: (list) => {
        this.participants.set(list);
        this.loadingParticipants.set(false);
      },
      error: () => this.loadingParticipants.set(false),
    });
  }

  submit(): void {
    const missing = [...this.ratings.values()].some((c) => c.invalid);
    if (this.form.invalid || missing) {
      this.form.markAllAsTouched();
      this.showMissing.set(true);
      if (missing) this.toast.warning(this.i18n.translate('evaluation.fillAll'));
      return;
    }
    const v = this.form.getRawValue();
    const body: Record<string, unknown> = {
      trainId: Number(v.trainId),
      participantId: Number(v.participantId),
      evQNotes: v.evQNotes?.trim() || null,
    };
    for (const [key, control] of this.ratings) body[key] = control.value;
    const dto = body as Partial<Evaluation>;
    this.save(this.isEdit ? this.service.update(this.id!, dto) : this.service.create(dto));
  }

  private addRating(key: string): FormControl<number | null> {
    let control = this.ratings.get(key);
    if (!control) {
      control = new FormControl<number | null>(null, Validators.required);
      this.ratings.set(key, control);
      this.form.addControl(key as never, control as never);
    }
    return control;
  }

  private countAnswered(): void {
    let n = 0;
    for (const q of this.questions()) if (this.ratings.get(q.key)?.value) n++;
    this.answeredCount.set(n);
  }
}
