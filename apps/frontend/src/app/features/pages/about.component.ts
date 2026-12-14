import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="app-card app-hero p-4 p-md-5 mb-4">
      <span class="eyebrow" style="color: var(--palette-sand)">{{ 'app.title' | t }}</span>
      <h1 class="h2 fw-bold mt-1 mb-2">{{ 'about.title' | t }}</h1>
      <p class="lead mb-0 hero-muted">{{ 'about.subtitle' | t }}</p>
    </section>

    <section class="app-card p-4 mb-4">
      <h2 class="h5 fw-bold mb-2"><i class="bi bi-bullseye accent-icon"></i> {{ 'about.missionTitle' | t }}</h2>
      <p class="mb-0">{{ 'about.mission' | t }}</p>
    </section>

    <h2 class="h5 fw-bold mb-3">{{ 'about.featuresTitle' | t }}</h2>
    <div class="row g-3 mb-4">
      @for (f of features; track f.title) {
        <div class="col-md-6 col-xl-3">
          <div class="app-card p-4 h-100">
            <span class="feature-icon {{ f.tone }}"><i class="bi {{ f.icon }}"></i></span>
            <h3 class="h6 fw-bold mt-3">{{ f.title | t }}</h3>
            <p class="text-app-muted small mb-0">{{ f.body | t }}</p>
          </div>
        </div>
      }
    </div>

    <div class="text-center">
      <a class="btn btn-app-primary" routerLink="/contact"><i class="bi bi-envelope"></i> {{ 'nav.contact' | t }}</a>
    </div>
  `,
  styles: [
    `
      .accent-icon {
        color: var(--palette-amber);
      }
      .feature-icon {
        width: 52px;
        height: 52px;
        border-radius: 16px;
        display: grid;
        place-items: center;
        font-size: 1.3rem;
        color: #fff;
        background: var(--palette-slate);
      }
      .feature-icon.amber {
        background: var(--palette-amber);
        color: var(--palette-midnight);
      }
      .feature-icon.sky {
        background: var(--palette-sky);
        color: var(--palette-midnight);
      }
      .feature-icon.sand {
        background: var(--palette-sand);
        color: var(--palette-midnight);
      }
    `,
  ],
})
export class AboutComponent {
  readonly features = [
    { icon: 'bi-clipboard-check', tone: '', title: 'about.f1Title', body: 'about.f1Body' },
    { icon: 'bi-calendar-event', tone: 'amber', title: 'about.f2Title', body: 'about.f2Body' },
    { icon: 'bi-bar-chart', tone: 'sky', title: 'about.f3Title', body: 'about.f3Body' },
    { icon: 'bi-translate', tone: 'sand', title: 'about.f4Title', body: 'about.f4Body' },
  ];
}
