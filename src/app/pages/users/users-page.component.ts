import { Component, computed, inject, signal } from '@angular/core';
import { avatarClass, initials } from '../../models/tenant.model';
import { BuildingsService } from '../../services/buildings.service';
import { UI } from '../../shared/ui';
import { UserDialogComponent } from './dialogs/user-dialog.component';
import { IconComponent } from '../../icon/icon.component';
import { AppUser, pageLabel, UserInput } from '../../models/user.model';
import { UsersService } from '../../services/users.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

type Dialog = { kind: 'add' } | { kind: 'edit'; user: AppUser } | null;

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [UserDialogComponent, IconComponent],
  templateUrl: './users-page.component.html',
})
export class UsersPageComponent {
  readonly ui = UI;
  readonly initials = initials;
  readonly avatarClass = avatarClass;
  readonly pageLabel = pageLabel;

  notify = inject(NotificationService);
  private users_service = inject(UsersService);
  private buildings_service = inject(BuildingsService);
  auth_service = inject(AuthService);

  buildingOptions = computed(() =>
    this.buildings_service.buildings().map((b) => ({ id: b.id, name: b.name })),
  );
  dialog = signal<Dialog>(null);
  message = signal<{ text: string; ok: boolean } | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  users: any = this.users_service.users;

  ngOnInit() {
    this.users_service.getRoles().then(() => this.users_service.getUsers());
  }

  scope(u: AppUser): string {
    if (u.allBuildings) return 'All buildings';
    const names = this.buildingOptions();
    return u.buildingIds
      .map(
        (id) =>
          names.find((b) => b.id === id)?.name.replace(/^Sunrise\s+/i, '') ??
          '',
      )
      .filter(Boolean)
      .join(', ');
  }

  pillClass(role: any): string {
    const base =
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ';
    switch (role) {
      case 'Owner':
        return base + 'bg-red-50 text-[#a8203d]';
      case 'Manager':
        return base + 'bg-blue-50 text-blue-700';
      case 'Accountant':
        return base + 'bg-emerald-50 text-emerald-700';
      default:
        return base + 'bg-amber-50 text-amber-700';
    }
  }

  openAdd() {
    this.dialog.set({ kind: 'add' });
  }

  openEdit(user: AppUser) {
    this.dialog.set({ kind: 'edit', user });
  }

  close() {
    this.dialog.set(null);
  }

  async onSave(input: UserInput) {
    if (this.dialog()?.kind === 'edit') {
      this.toast('Editing is not available yet.', false);
      return;
    }
    try {
      const res = await this.users_service.add(input);
      this.close();
      await this.users_service.getUsers();
      this.notify.success(
        `User created. Temporary password: ${res.temporary_password}`,
      );
    } catch (e: any) {
      this.notify.error('Could not create user');
    }
  }

  toggle(u: AppUser) {
    this.toast('Switching users on or off is not available yet.', false);
  }

  private toast(text: string, ok: boolean) {
    this.message.set({ text, ok });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.message.set(null), 5000);
  }
}
