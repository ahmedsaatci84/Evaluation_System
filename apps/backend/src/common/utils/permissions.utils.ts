import { UserRole } from '../enums/role.enum.js';

export interface RolePermissions {
  isAdmin: boolean;
  isUser: boolean;
  isGuest: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewContacts: boolean;
  canManageSystem: boolean;
}

/** Mirrors the Django `UserProfile.can_*` helpers so the UI can show the same permission checklist. */
export function permissionsForRole(role: UserRole): RolePermissions {
  const isAdmin = role === UserRole.Admin;
  const isUser = role === UserRole.User;
  const staff = isAdmin || isUser;
  return {
    isAdmin,
    isUser,
    isGuest: role === UserRole.Guest,
    canCreate: staff,
    canEdit: staff,
    canDelete: isAdmin,
    canViewContacts: staff,
    canManageSystem: isAdmin,
  };
}
