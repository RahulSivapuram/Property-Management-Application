import { Injectable, computed, signal } from '@angular/core';
import { UserInput } from '../models/user.model';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment';
import { firstValueFrom } from 'rxjs';
import { PAGE_ACCESS } from '../models/role_model';

const LABEL: Record<string, string> = {
  super_admin: 'Owner',
  admin: 'Owner',
  manager: 'Manager',
  accountant: 'Accountant',
  security: 'Security',
};
const rolePages = (pages: string[] = []) =>
  pages.includes('all_pages') ? PAGE_ACCESS.map((p) => p.key) : pages;

@Injectable({ providedIn: 'root' })
export class UsersService {
  private raw = signal<any[]>([]);
  roles = signal<any[]>([]);

  users = computed(() =>
    this.raw().map((u) => {
      const rid = u.role_id ?? u.role?.role_id;
      const r =
        this.roles().find((x) => x.role_id === rid) ??
        (typeof u.role === 'object' ? u.role : null);
      const name =
        r?.role_name ?? (typeof u.role === 'string' ? u.role : u.role_name);
      return {
        id: u.id,
        name: u.full_name ?? u.name,
        email: u.email,
        phone: u.phone,
        active: u.is_active ?? u.active ?? true,
        role_id: rid,
        role: LABEL[name] ?? name ?? '',
        allBuildings: ['super_admin', 'admin'].includes(name),
        buildingIds: u.building_ids ?? [],
        pages: rolePages(r?.pages),
      };
    }),
  );

  managers = computed(() =>
    this.users()
      .filter((u: any) => u.role === 'Manager' && u.active)
      .map((u: any) => ({ id: u.id as number, name: u.name as string })),
  );

  constructor(private http: HttpClient) {}

  getUsers() {
    return firstValueFrom(
      this.http.get<any[]>(environment.webserviceurl + 'users_roles/getusers'),
    ).then((res) => {
      console.log(res);

      this.raw.set(res);
    });
  }

  getRoles() {
    return firstValueFrom(
      this.http.get<any[]>(environment.webserviceurl + 'users_roles/getroles'),
    ).then((res) => this.roles.set(res));
  }

  add(input: UserInput) {
    return firstValueFrom(
      this.http.post<{ user: any; temporary_password: string }>(
        environment.webserviceurl + 'users_roles/create_user',
        {
          full_name: input.name,
          email: input.email,
          phone: input.phone,
          role_name: input.role.role_name,
        },
      ),
    );
  }
}
