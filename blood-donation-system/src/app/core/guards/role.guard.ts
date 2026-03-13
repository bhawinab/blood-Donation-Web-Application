import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

export type AllowedRole = 'admin' | 'staff' | 'donor' | 'recipient';

/**
 * Factory function — produces a CanActivateFn that allows only the given roles.
 *
 * Usage in routes:
 *   canActivate: [roleGuard(['admin', 'staff'])]
 */
export function roleGuard(allowedRoles: AllowedRole[]): CanActivateFn {
  return (_route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const auth   = inject(AuthService);
    const router = inject(Router);

    if (!auth.isLoggedIn) {
      router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }

    if (allowedRoles.includes(auth.userRole as AllowedRole)) {
      return true;
    }

    // Authenticated but wrong role → redirect to their default home
    router.navigate(['/']);
    return false;
  };
}
