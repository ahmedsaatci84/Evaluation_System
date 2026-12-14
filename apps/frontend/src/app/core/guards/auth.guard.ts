import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import type { UserRole } from '../models/auth.models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Requires a signed-in user. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) return true;
  return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
};

/** Requires one of the given roles. Usage: `canActivate: [authGuard, rolesGuard(['admin'])]`. */
export function rolesGuard(roles: UserRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);
    if (auth.isAuthenticated() && auth.is(...roles)) return true;
    if (!auth.isAuthenticated()) return router.createUrlTree(['/login']);
    toast.error('error.generic');
    return router.createUrlTree(['/dashboard/home']);
  };
}

/** Keeps authenticated users away from login/register. */
export const guestOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() ? router.createUrlTree(['/dashboard/home']) : true;
};
