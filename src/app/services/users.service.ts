import { Injectable, computed, inject, signal } from '@angular/core';
import { UserInput } from '../models/user.model';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environment';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from './notification.service';

const LABEL: Record<string, string> = {
  super_admin: 'Owner',
  admin: 'Owner',
  manager: 'Manager',
  accountant: 'Accountant',
  security: 'Security',
};

@Injectable({ providedIn: 'root' })
export class UsersService {
  private raw = signal<any[]>([]);
  roles = signal<any[]>([]);

  notify = inject(NotificationService);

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
        role: LABEL[name ?? ''] ?? name ?? '',
        allBuildings: ['super_admin', 'admin'].includes(name),
        buildingIds: u.building_ids ?? [],
        pages: this.rolePages(r?.pages),
      };
    }),
  );

  managers = computed(() =>
    this.users()
      .filter((u: any) => u.role === 'Manager' && u.active)
      .map((u: any) => ({ id: u.id as number, name: u.name as string })),
  );

  rolePages = (pages: (string | { key: string })[] = []): string[] =>
    pages.map((p) => (typeof p === 'string' ? p : p.key));

  constructor(private http: HttpClient) {}

  PAGE_ACCESS = computed(() => {
    const pages = new Map<string, string>();

    this.roles().forEach((role) => {
      (role.pages ?? []).forEach((page: any) => {
        if (typeof page === 'string') {
          pages.set(page, this.formatPageLabel(page));
        } else {
          pages.set(page.key, page.label);
        }
      });
    });

    return Array.from(pages, ([key, label]) => ({ key, label }));
  });

  ROLE_PAGES = computed<Record<string, string[]>>(() => {
    const result: Record<string, string[]> = {};

    this.roles().forEach((role) => {
      result[role.role_name] = role.pages ?? [];
    });

    return result;
  });

  private formatPageLabel(key: string): string {
    const labels: Record<string, string> = {
      'rent-collection': 'Rent collection',
      'electricity-water': 'Electricity and water',
      'users-roles': 'Users and roles',
      'owner-settings': 'Owner Settings',
    };

    return (
      labels[key] ??
      key.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    );
  }

  async getUsers() {
    try {
      const res = await firstValueFrom(
        this.http.get<any[]>(
          environment.webserviceurl + 'users_roles/getusers',
        ),
      );
      this.raw.set(res);
    } catch (error) {
      console.log('getRoles', error);

      if (error instanceof HttpErrorResponse) {
        if (error.status === 403) {
          this.notify.error('You do not have enough permissions');
          return;
        }
      }

      this.notify.error('Failed to fetch roles');
    }
  }

  async getRoles() {
    try {
      const res = await firstValueFrom(
        this.http.get<any[]>(
          environment.webserviceurl + 'users_roles/getroles',
        ),
      );

      this.roles.set(res);
    } catch (error) {
      console.log('getRoles', error);

      if (error instanceof HttpErrorResponse) {
        if (error.status === 403) {
          this.notify.error('You do not have enough permissions');
          return;
        }
      }

      this.notify.error('Failed to fetch roles');
    }
  }

  add(input: UserInput) {
    return firstValueFrom(
      this.http.post<{ user: any; temporary_password: string }>(
        environment.webserviceurl + 'auth/create_user',
        {
          full_name: input.name,
          email: input.email,
          phone: input.phone,
          role_name: input.role.role_name,
        },
      ),
    );
  }

  async editUser(userId: number, input: UserInput) {
    console.log('editUser', input);
    await this.updateUser(userId, input);
    return await this.updateUserRole(userId, input.role.role_name);
  }

  updateUser(userId: number, input: UserInput) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `users_roles/update_user/${userId}`,
        {
          full_name: input.name,
          email: input.email,
          phone: input.phone,
        },
      ),
    );
  }

  updateUserRole(userId: number, roleName: string) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `users_roles/update_user_role/${userId}`,
        {
          role_name: roleName,
        },
      ),
    );
  }

  updateRole(roleId: number, buildings: number[], pages: string[]) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `users_roles/update_role/${roleId}`,
        {
          buildings,
          pages,
        },
      ),
    );
  }

  resetPassword(userId: number) {
    return firstValueFrom(
      this.http.post<{ temporary_password: string }>(
        environment.webserviceurl + `users_roles/reset_password/${userId}`,
        {},
      ),
    );
  }

  changePassword(userId: number, newPassword: string) {
    return firstValueFrom(
      this.http.post<{ message: string }>(
        environment.webserviceurl + `users_roles/change_password/${userId}`,
        { new_password: newPassword },
      ),
    );
  }
}
