import { PAGE_ACCESS, PageKey, Role } from './role_model';

export const ROLE_HINT: Record<any, string> = {
  Owner: 'Sees everything, in every building.',
  Manager: 'Manages assigned buildings and daily operations.',
  Accountant: 'Handles rent, expenses, utilities, reports and closing.',
  Security: 'Manages visitor gate passes only.',
};

export const pageLabel = (key: PageKey) =>
  PAGE_ACCESS.find((p) => p.key === key)?.label ?? key;

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  allBuildings: boolean;
  buildingIds: number[];
  pages: PageKey[];
  active: boolean;
  createdAt: string;
}

export type UserInput = Omit<AppUser, 'id' | 'createdAt' | 'active'> & {
  password?: string;
};
