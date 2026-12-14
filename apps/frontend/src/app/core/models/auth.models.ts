export type UserRole = 'admin' | 'user' | 'guest';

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

export interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  language: string;
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string;
  updatedAt: string;
  permissions: RolePermissions;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: User;
  message?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  passwordConfirm: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  language?: string;
}
