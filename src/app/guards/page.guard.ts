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
  const auth = inject(AuthService);
  const router = inject(Router);

  const key = route.data['page'] as string | undefined;

  if (!key) return true;

  await auth.ready();

  if (auth.can(key)) return true;

  const first = NAV_ORDER.find((k) => auth.can(k));

  return router.createUrlTree([first ? '/' + first : '/login']);
};
