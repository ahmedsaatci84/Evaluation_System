import { SUPPORTED_LANGUAGES, type Language } from '../enums/role.enum.js';

/** Minimal Accept-Language parse used where the i18n request context is not available (exception filters). */
export function pickLocale(acceptLanguage: string | undefined, fallback: Language = 'en'): Language {
  if (!acceptLanguage) return fallback;
  const candidates = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=');
      return { tag: tag.toLowerCase().split('-')[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const candidate of candidates) {
    if ((SUPPORTED_LANGUAGES as readonly string[]).includes(candidate.tag)) {
      return candidate.tag as Language;
    }
  }
  return fallback;
}
