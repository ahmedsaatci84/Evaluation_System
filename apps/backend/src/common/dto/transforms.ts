import { Transform } from 'class-transformer';

/** Trims string input; other values pass through unchanged. */
export const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

/** Turns '' and undefined into null (for optional fields that can be cleared). */
export const emptyToNull = () => Transform(({ value }) => (value === '' || value === undefined ? null : value));

/**
 * Parses a boolean query-string parameter ('true' / 'false').
 * Reads the raw query string: implicit conversion has already turned 'false' into true in `value`.
 */
export const queryBoolean = () =>
  Transform(({ obj, key }) => {
    const raw = (obj as Record<string, unknown>)[key];
    return raw === 'true' ? true : raw === 'false' ? false : raw;
  });
