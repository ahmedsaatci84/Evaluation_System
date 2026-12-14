import { Pipe, type PipeTransform, inject } from '@angular/core';
import { TranslationService } from './translation.service';

/**
 * Impure pipe so bound text re-renders the instant the language signal changes.
 * Usage: {{ 'nav.home' | t }} or {{ 'common.resultsCount' | t: { count: n } }}
 */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(TranslationService);

  transform(key: string, params?: Record<string, string | number>): string {
    // Touch the signal so Angular tracks it for this impure pipe.
    this.i18n.lang();
    return this.i18n.translate(key, params);
  }
}
