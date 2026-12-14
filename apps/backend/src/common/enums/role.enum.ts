export enum UserRole {
  Admin = 'admin',
  User = 'user',
  Guest = 'guest',
}

/** Roles allowed to create and edit reference data (Django: `can_create` / `can_edit`). */
export const STAFF_ROLES = [UserRole.Admin, UserRole.User] as const;

export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
