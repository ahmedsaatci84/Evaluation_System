import type { TrainingSession } from '../../core/models/domain.models';

/** Translation keys for each user role. */
export const ROLE_KEYS: Record<string, string> = { admin: 'users.roleAdmin', user: 'users.roleUser', guest: 'users.roleGuest' };

/** Up to two initials from a name, e.g. "Sara Ali" -> "SA". */
export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

/** "#12 · Course name · Professor · 2026-11-12" for selects and summaries. */
export function sessionLabel(s: TrainingSession | null | undefined): string {
  if (!s) return '';
  return [`#${s.trainId}`, s.course?.courseName, s.professor?.profName, s.trainDate?.slice(0, 10)].filter(Boolean).join(' · ');
}
