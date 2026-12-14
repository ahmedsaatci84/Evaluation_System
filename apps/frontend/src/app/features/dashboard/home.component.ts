import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import type { EvaluationQuestion, HomeStats } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService, EvaluationsService } from '../../core/services/domain.services';

interface Tile {
  label: string;
  value: string | number;
  icon: string;
  tone: '' | 'accent' | 'sky' | 'sand' | 'navy';
  link?: string;
  extra?: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="app-card app-hero hero p-4 p-md-5 mb-4">
      <div class="hero-row">
        <div class="min-w-0">
          <span class="eyebrow hero-eyebrow">{{ 'dashboard.statistics' | t }}</span>
          <h1 class="h3 fw-bold mt-1 mb-1">{{ 'ui.greeting' | t: { name: auth.user()?.firstName || auth.user()?.username || '' } }}</h1>
          <p class="hero-muted mb-0">{{ 'dashboard.welcome' | t }}</p>
        </div>
        @if (stats(); as s) {
          <div class="hero-score" [attr.aria-label]="('dashboard.averageRating' | t) + ': ' + (s.overallAverage | number: '1.1-1')">
            <span class="score-ring" [style.--p]="s.overallAverage * 10">
              <span class="score-val">{{ s.overallAverage | number: '1.1-1' }}</span>
            </span>
            <span class="hero-muted small">{{ 'dashboard.averageRating' | t }}</span>
          </div>
        }
      </div>
      <a class="btn btn-app-accent mt-4 d-inline-flex align-items-center gap-2" routerLink="/evaluations/new">
        <i class="bi bi-plus-lg" aria-hidden="true"></i> {{ 'nav.addEvaluation' | t }}
      </a>
    </section>

    @if (stats(); as s) {
      <div class="row g-3 mb-4">
        @for (tile of tiles(); track tile.label) {
          <div class="col-sm-6 col-xl-3">
            @if (tile.link && auth.is('admin', 'user')) {
              <a class="app-card stat-tile text-reset text-decoration-none h-100" [routerLink]="tile.link">
                <ng-container *ngTemplateOutlet="tileBody; context: { $implicit: tile }" />
              </a>
            } @else {
              <div class="app-card stat-tile h-100">
                <ng-container *ngTemplateOutlet="tileBody; context: { $implicit: tile }" />
              </div>
            }
          </div>
        }
      </div>

      <div class="row g-3">
        <div class="col-lg-7">
          <section class="app-card p-4 h-100">
            <div class="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div>
                <h2 class="card-title-sm">{{ 'dashboard.questionAverages' | t }}</h2>
                <p class="text-app-muted small mb-0">{{ 'dashboard.averageRating' | t }}: {{ s.overallAverage | number: '1.1-1' }} / 10</p>
              </div>
              <span class="pill pill-sand"><i class="bi bi-bar-chart" aria-hidden="true"></i> {{ s.questionAverages.length }}</span>
            </div>
            @if (s.totalEvaluations === 0) {
              <div class="empty-state"><i class="bi bi-bar-chart" aria-hidden="true"></i>{{ 'common.noData' | t }}</div>
            } @else {
              <ul class="bars list-unstyled mb-0" role="list">
                @for (q of s.questionAverages; track q.key) {
                  <li class="bar-row" [title]="questionText(q.key) + ' — ' + (q.average | number: '1.1-1')">
                    <span class="bar-label">{{ 'dashboard.question' | t: { number: q.number } }}</span>
                    <span class="bar-track" role="img" [attr.aria-label]="questionText(q.key) + ': ' + (q.average | number: '1.1-1')">
                      <span class="bar-fill" [style.width.%]="q.average * 10"></span>
                    </span>
                    <span class="bar-value">{{ q.average | number: '1.1-1' }}</span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>

        <div class="col-lg-5">
          <section class="app-card p-4 h-100">
            <h2 class="card-title-sm mb-3">{{ 'dashboard.topCourses' | t }}</h2>
            @for (c of s.topCourses; track c.cid; let i = $index) {
              <div class="d-flex align-items-center gap-3 py-2 border-bottom-soft">
                <span class="rank">{{ i + 1 }}</span>
                <div class="flex-grow-1 min-w-0">
                  <div class="fw-semibold text-truncate">{{ c.courseName ?? ('common.na' | t) }}</div>
                  @if (c.courseCode) {
                    <small class="text-app-muted">{{ c.courseCode }}</small>
                  }
                </div>
                <span class="pill pill-on">{{ 'dashboard.evaluationCount' | t: { count: c.evaluationCount } }}</span>
              </div>
            } @empty {
              <p class="text-app-muted mb-0">{{ 'common.noData' | t }}</p>
            }
          </section>
        </div>

        @if (auth.is('admin', 'user')) {
          <div [class]="auth.permissions()?.canViewContacts ? 'col-lg-7' : 'col-12'">
            <section class="app-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="card-title-sm">{{ 'dashboard.recentEvaluations' | t }}</h2>
                <a class="small fw-semibold" routerLink="/evaluations">{{ 'common.viewAll' | t }} <i class="bi bi-arrow-right flip-rtl" aria-hidden="true"></i></a>
              </div>
              <div class="table-responsive">
                <table class="table table-sm app-table">
                  <thead>
                    <tr>
                      <th>{{ 'evaluation.participant' | t }}</th>
                      <th>{{ 'evaluation.course' | t }}</th>
                      <th>{{ 'evaluation.avg' | t }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (e of s.recentEvals; track e.id) {
                      <tr>
                        <td>{{ e.participant?.participantName ?? ('common.na' | t) }}</td>
                        <td>{{ e.train?.course?.courseName ?? ('common.na' | t) }}</td>
                        <td>
                          @if (e.average !== null) {
                            <span class="pill" [class.pill-on]="e.average >= 7" [class.pill-warn]="e.average < 7">{{ e.average | number: '1.1-1' }}</span>
                          } @else {
                            <span class="text-app-muted">-</span>
                          }
                        </td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="3" class="text-app-muted">{{ 'evaluation.empty' | t }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        }

        @if (auth.permissions()?.canViewContacts) {
          <div class="col-lg-5">
            <section class="app-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="card-title-sm">{{ 'dashboard.recentContacts' | t }}</h2>
                <a class="small fw-semibold" routerLink="/contacts">{{ 'common.viewAll' | t }} <i class="bi bi-arrow-right flip-rtl" aria-hidden="true"></i></a>
              </div>
              @for (c of s.recentContacts; track c.id) {
                <div class="py-2 border-bottom-soft">
                  <div class="d-flex justify-content-between gap-2">
                    <span class="fw-semibold text-truncate">{{ c.name }}</span>
                    <small class="text-app-muted text-nowrap">{{ c.createdAt | date: 'yyyy-MM-dd' }}</small>
                  </div>
                  <div class="small text-truncate">
                    @if (!c.isRead) {
                      <span class="pill pill-warn me-1">{{ 'contact.unread' | t }}</span>
                    }
                    {{ c.subject }}
                  </div>
                </div>
              } @empty {
                <p class="text-app-muted mb-0">{{ 'common.noData' | t }}</p>
              }
            </section>
          </div>
        }
      </div>
    } @else {
      <div class="text-center text-app-muted py-5"><span class="spinner-border spinner-border-sm me-2"></span>{{ 'app.loading' | t }}</div>
    }

    <ng-template #tileBody let-tile>
      <span class="stat-icon {{ tile.tone }}"><i class="bi {{ tile.icon }}" aria-hidden="true"></i></span>
      <div class="min-w-0">
        <div class="stat-value">{{ tile.value }}</div>
        <div class="stat-label">{{ tile.label | t }}</div>
        @if (tile.extra) {
          <small class="text-app-muted">{{ tile.extra }}</small>
        }
      </div>
      @if (tile.link) {
        <i class="bi bi-arrow-right stat-go" aria-hidden="true"></i>
      }
    </ng-template>
  `,
  styles: [
    `
      .hero-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
      }
      .hero-eyebrow {
        color: var(--palette-sand);
      }
      .hero-score {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.4rem;
      }
      .score-ring {
        --p: 0;
        width: 104px;
        height: 104px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: conic-gradient(var(--palette-amber) calc(var(--p) * 1%), rgba(255, 255, 255, 0.12) 0);
      }
      .score-val {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 1.6rem;
        font-weight: 800;
        color: #fff;
        background: var(--palette-midnight);
        font-variant-numeric: tabular-nums;
      }
      .flip-rtl {
        display: inline-block;
      }
      :host-context([dir='rtl']) .flip-rtl {
        transform: scaleX(-1);
      }
      .bars {
        display: grid;
        gap: 0.45rem;
      }
      .bar-row {
        display: grid;
        grid-template-columns: 3rem 1fr 2.5rem;
        align-items: center;
        gap: 0.75rem;
        padding: 2px 0;
        cursor: default;
      }
      .bar-row:hover .bar-track {
        outline: 1px solid var(--app-border);
      }
      .bar-label {
        font-size: 0.8rem;
        color: var(--app-muted);
      }
      .bar-track {
        display: block;
        height: 10px;
        border-radius: 999px;
        background: var(--app-chart-track);
        overflow: hidden;
      }
      .bar-fill {
        display: block;
        height: 100%;
        background: var(--app-chart-bar);
        border-radius: 999px;
        transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bar-value {
        font-size: 0.85rem;
        font-weight: 600;
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .rank {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 0.85rem;
        background: var(--palette-sand);
        color: var(--palette-midnight);
        flex-shrink: 0;
      }
      .border-bottom-soft {
        border-bottom: 1px solid var(--app-border);
      }
      .border-bottom-soft:last-child {
        border-bottom: 0;
      }
    `,
  ],
})
export class HomeComponent implements OnInit {
  private readonly dashboard = inject(DashboardService);
  private readonly evaluations = inject(EvaluationsService);
  readonly auth = inject(AuthService);
  private readonly i18n = inject(TranslationService);

  readonly stats = signal<HomeStats | null>(null);
  private readonly questions = signal<EvaluationQuestion[]>([]);

  readonly tiles = computed<Tile[]>(() => {
    const s = this.stats();
    if (!s) return [];
    const tiles: Tile[] = [
      { label: 'dashboard.totalEvaluations', value: s.totalEvaluations, icon: 'bi-clipboard-check', tone: '', link: '/evaluations' },
      { label: 'dashboard.averageRating', value: s.overallAverage.toFixed(1), icon: 'bi-star-fill', tone: 'accent' },
      { label: 'dashboard.last30', value: s.recentEvaluations, icon: 'bi-graph-up-arrow', tone: 'sky' },
      { label: 'dashboard.professors', value: s.totalProfessors, icon: 'bi-person-badge', tone: 'navy', link: '/professors' },
      { label: 'dashboard.courses', value: s.totalCourses, icon: 'bi-book', tone: '', link: '/courses' },
      { label: 'dashboard.participants', value: s.totalParticipants, icon: 'bi-people', tone: 'sand', link: '/participants' },
      { label: 'dashboard.locations', value: s.totalLocations, icon: 'bi-geo-alt', tone: 'sky', link: '/locations' },
    ];
    if (this.auth.permissions()?.canViewContacts) {
      tiles.push({
        label: 'dashboard.contactMessages',
        value: s.totalContacts,
        icon: 'bi-envelope',
        tone: 'accent',
        link: '/contacts',
        extra: `${s.unreadContacts} ${this.i18n.translate('dashboard.unread')}`,
      });
    }
    return tiles;
  });

  ngOnInit(): void {
    this.dashboard.home().subscribe((s) => this.stats.set(s));
    this.evaluations.questions().subscribe((res) => this.questions.set(res.questions));
  }

  questionText(key: string): string {
    return this.questions().find((q) => q.key === key)?.text ?? key;
  }
}
