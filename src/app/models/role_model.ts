export type RoleType =
  | 'super_admin'
  | 'admin'
  | 'manager'
  | 'accountant'
  | 'security';

export interface Role {
  role_id: number;
  role_name: RoleType;
  buildings: number[];
  pages: string[];
}
