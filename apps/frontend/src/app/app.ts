import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast-container.component';
import { TranslationService } from './core/i18n/translation.service';

/** Root component: a router outlet (the shell vs. standalone pages is decided by routing) plus global toasts. */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    <app-toast-container />
  `,
})
export class App {
  // Instantiate early so <html lang/dir> is set before first paint.
  private readonly i18n = inject(TranslationService);
}
