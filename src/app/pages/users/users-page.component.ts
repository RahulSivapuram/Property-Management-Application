import { Component, computed, inject, signal } from '@angular/core';
import { avatarClass, initials } from '../../models/tenant.model';
import { BuildingsService } from '../../services/buildings.service';
import { UI } from '../../shared/ui';
import { UserDialogComponent } from './dialogs/user-dialog.component';
import { IconComponent } from '../../icon/icon.component';
import { AppUser, UserInput } from '../../models/user.model';
import { UsersService } from '../../services/users.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { OwnerSettingsService } from '../../services/owner-settings.service';
import { SetUserPasswordDialogComponent } from '../../shared/set-user-password-dialog.component';

type Dialog = { kind: 'add' } | { kind: 'edit'; user: AppUser } | null;

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [UserDialogComponent, IconComponent, SetUserPasswordDialogComponent],
  templateUrl: './users-page.component.html',
})
export class UsersPageComponent {
  readonly ui = UI;
  readonly initials = initials;
  readonly avatarClass = avatarClass;

  tempPassword = signal<{ name: string; password: string } | null>(null);
  copied = signal(false);
  notify = inject(NotificationService);
  private users_service = inject(UsersService);
  private buildings_service = inject(BuildingsService);
  auth_service = inject(AuthService);
  ownerSettingsService = inject(OwnerSettingsService);

  pageLabel = (key: any) =>
    this.users_service.PAGE_ACCESS().find((p) => p.key === key)?.label ?? key;
  buildingOptions = computed(() =>
    this.buildings_service.buildings().map((b) => ({ id: b.id, name: b.name })),
  );
  dialog = signal<Dialog>(null);
  message = signal<{ text: string; ok: boolean } | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  users: any = this.users_service.users;

  async ngOnInit() {
    try {
      await Promise.all([
        this.users_service.getRoles(),
        this.users_service.getUsers(),
      ]);
    } catch {
      this.notify.error('Could not load users');
    }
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

  async onUserEdit(input: UserInput, data: any) {
    try {
      if (this.dialog()?.kind === 'edit') {
        await this.users_service.editUser(data.id, input);
        this.close();
        await this.users_service.getUsers();
        this.notify.success(`User Edited Successfully`);
      }
    } catch (e) {
      this.notify.error('Could not edit user');
      console.log(e);
    }
  }

  async onSave(input: UserInput) {
    try {
      if (this.dialog()?.kind != 'edit') {
        const res = await this.users_service.add(input);
        this.close();
        await this.users_service.getUsers();
        this.notify.success(
          `User created. Temporary password: ${res.temporary_password}`,
        );
      }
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

  async resetPassword(u: AppUser) {
    if (
      !confirm(
        `Reset the password for ${u.name}? Their current password stops working.`,
      )
    )
      return;
    try {
      const res = await this.users_service.resetPassword(Number(u.id));
      this.tempPassword.set({ name: u.name, password: res.temporary_password });
    } catch (e: any) {
      this.notify.error(e.error?.detail ?? 'Could not reset the password');
    }
  }

  async copyPassword() {
    await navigator.clipboard.writeText(this.tempPassword()!.password);
    this.copied.set(true);
  }

  closeTemp() {
    this.tempPassword.set(null);
    this.copied.set(false);
  }

  changeTarget = signal<AppUser | null>(null);
  changeBusy = signal(false);
  changeError = signal<string | null>(null);

  openChangeUserPassword(u: AppUser) {
    this.changeError.set(null);
    this.changeTarget.set(u);
  }

  async saveUserPassword(password: string) {
    const u = this.changeTarget();
    if (!u) return;
    this.changeBusy.set(true);
    this.changeError.set(null);
    try {
      await this.users_service.changePassword(Number(u.id), password);
      this.changeTarget.set(null);
      this.notify.success(`Password updated for ${u.name}`);
    } catch (e: any) {
      this.changeError.set(
        typeof e.error?.detail === 'string'
          ? e.error.detail
          : 'Could not update the password.',
      );
    } finally {
      this.changeBusy.set(false);
    }
  }
}
