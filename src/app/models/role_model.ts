export const ROLE_TYPES = [
  'super_admin',
  'admin',
  'manager',
  'accountant',
  'security',
] as const;

export const PAGE_ACCESS = [
  { key: 'owners', label: 'Owners' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'profitability', label: 'Profitability' },
  { key: 'buildings', label: 'Buildings' },
  { key: 'units', label: 'Units' },
  { key: 'tenants', label: 'Tenants' },
  { key: 'rent', label: 'Rent collection' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'utilities', label: 'Electricity and water' },
  { key: 'reports', label: 'Reports' },
  { key: 'closing', label: 'Monthly closing' },
  { key: 'gate', label: 'Visitor gate' },
  { key: 'users', label: 'Users and roles' },
] as const;

export type PageKey = (typeof PAGE_ACCESS)[number]['key'];

const ALL_PAGES: PageKey[] = PAGE_ACCESS.map((p) => p.key);

export const ROLE_PAGES: Record<any, PageKey[]> = {
  Owner: ALL_PAGES,

  Manager: [
    'dashboard',
    'profitability',
    'buildings',
    'units',
    'tenants',
    'rent',
    'expenses',
    'utilities',
    'gate',
    'reports',
  ],

  Accountant: [
    'dashboard',
    'profitability',
    'tenants',
    'rent',
    'expenses',
    'utilities',
    'reports',
    'closing',
  ],

  Security: ['gate'],
};

export type RoleType = (typeof ROLE_TYPES)[number];

export interface Role {
  role_id: number;
  role_name: RoleType;
  buildings: number[];
  pages: string[];
}
