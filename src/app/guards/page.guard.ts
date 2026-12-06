import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
export const NAV_ORDER = [
  'dashboard',
  'profitability',
  'buildings',
  'units',
  'tenants',
  'rent-collection',
  'expenses',
  'electricity-water',
  'reports',
  'monthly-closing',
  'users-roles',
  'owner-settings',
  'owners',
];

export const pageGuard: CanActivateChildFn = async (route) => {
  const key = route.data['page'] as string | undefined;
  if (!key) return true;
  const auth = inject(AuthService);
  await auth.ready();
  if (auth.can(key)) return true;
  const first = NAV_ORDER.find((k) => auth.can(k));
  return inject(Router).createUrlTree([first ? '/' + first : '/login']);
};
