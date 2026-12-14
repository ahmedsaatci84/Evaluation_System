import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import type { Language } from '../models/common.models';
import { TRANSLATIONS } from './translations';

const STORAGE_KEY = 'eval.language';

/**
 * Runtime translation + direction. Switching language updates the signal, the <html lang/dir>
 * attributes and localStorage, with no page reload. Arabic is RTL, English is LTR.
 */
@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly document = inject(DOCUMENT);
  private readonly _lang = signal<Language>(this.initialLanguage());

  readonly lang = this._lang.asReadonly();
  readonly isRtl = computed(() => this._lang() === 'ar');
  readonly dir = computed<'rtl' | 'ltr'>(() => (this.isRtl() ? 'rtl' : 'ltr'));

  constructor() {
    this.apply(this._lang());
  }

  /** Translate a key with optional `{placeholder}` args; falls back to the key itself. */
  translate(key: string, params?: Record<string, string | number>): string {
    const dict = TRANSLATIONS[this._lang()];
    let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${name}\\}`, 'g'), String(value));
      }
    }
    return text;
  }

  setLanguage(lang: Language): void {
    if (lang === this._lang()) return;
    this._lang.set(lang);
    this.apply(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage unavailable */
    }
  }

  toggle(): void {
    this.setLanguage(this._lang() === 'en' ? 'ar' : 'en');
  }

  private apply(lang: Language): void {
    const html = this.document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  }

  private initialLanguage(): Language {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {
      /* ignore */
    }
    return 'en';
  }
}
