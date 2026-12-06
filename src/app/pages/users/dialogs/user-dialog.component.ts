import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UsersService } from '../../../services/users.service';
import { ModalComponent } from '../../../shared/modal.component';
import { IconComponent } from '../../../icon/icon.component';
import { AppUser, ROLE_HINT, UserInput } from '../../../models/user.model';
import { UI } from '../../../shared/ui';

@Component({
  selector: 'app-user-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal
      [heading]="user() ? 'Edit user' : 'Add user'"
      subtitle="Choose a role, then switch pages on or off for this person."
      size="lg"
      (closed)="cancel.emit()"
    >
      <form
        id="userForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2"
        novalidate
      >
        <label [class]="ui.label">
          <span>Name <span [class]="ui.req">*</span></span>
          <input formControlName="name" autocomplete="off" [class]="ui.input" />
          @if (nameError(); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </label>

        <label [class]="ui.label">
          <span>Phone <span [class]="ui.req">*</span></span>
          <input
            formControlName="phone"
            inputmode="numeric"
            placeholder="98490 12345"
            [class]="ui.input"
          />
          @if (phoneError(); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </label>

        <label [class]="ui.label">
          <span>Email <span [class]="ui.req">*</span></span>
          <input
            formControlName="email"
            autocomplete="off"
            placeholder="kavya@gmail.com"
            [class]="ui.input"
          />
          @if (emailError(); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </label>

        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <span class="text-xs font-semibold text-gray-800">Role</span>
          <div [class]="ui.segWrap" role="radiogroup" aria-label="Role">
            @for (r of roles(); track r.role_id) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="roleId() === r.role_id"
                [disabled]="lockRole()"
                [class]="
                  ui.segBtn +
                  ' disabled:cursor-not-allowed ' +
                  (roleId() === r.role_id ? ui.segOn : ui.segOff)
                "
                (click)="setRole(r)"
              >
                {{ r.role_name }}
              </button>
            }
          </div>
          <span [class]="ui.hint">
            {{ role()?.role_name }}
            @if (lockRole()) {
              This is the only active owner, so the role cannot change.
            }
          </span>
        </div>

        <div class="flex flex-col gap-2 sm:col-span-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-gray-800">Buildings</span>
            @if (!hasFullAccess()) {
              <label>
                <input
                  type="checkbox"
                  [checked]="allBuildings()"
                  (change)="allBuildings.set(!allBuildings())"
                />
                All buildings
              </label>
            }
          </div>
          @if (hasFullAccess()) {
            <p class="text-sm text-gray-500">
              Admins have access to every building.
            </p>
          } @else if (allBuildings()) {
            <p class="text-sm text-gray-500">
              This user has access to all buildings.
            </p>
          } @else {
            <div class="flex flex-wrap gap-2">
              @for (b of buildings(); track b.id) {
                <button
                  type="button"
                  [class]="chip(buildingIds().includes(b.id))"
                  (click)="toggleBuilding(b.id)"
                >
                  {{ b.name }}
                </button>
              }
            </div>
          }
          <!-- @if (buildingsError()) {
            <p class="text-xs text-red-600">{{ buildingsError() }}</p>
          } -->
        </div>

        <div class="flex flex-col gap-2 sm:col-span-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-gray-800"
              >Pages this person can open</span
            >
            @if (!isOwner()) {
              <button
                type="button"
                class="text-[11px] font-semibold text-[#a8203d] hover:underline"
                (click)="resetPages()"
              >
                Reset to {{ role() }} defaults
              </button>
            }
          </div>
          <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            @for (p of pageList; track p.key) {
              <label
                [class]="
                  'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ' +
                  (isOwner()
                    ? 'cursor-not-allowed border-gray-100 bg-gray-50 text-gray-500'
                    : pages().includes(p.key)
                      ? 'cursor-pointer border-[#a8203d]/30 bg-red-50/60 text-gray-900'
                      : 'cursor-pointer border-gray-200 bg-white text-gray-600 hover:border-gray-300')
                "
              >
                <input
                  type="checkbox"
                  [checked]="hasFullAccess() || pages().includes(p.key)"
                  [disabled]="hasFullAccess()"
                  (change)="togglePage(p.key)"
                />
                {{ p.label }}
              </label>
            }
          </div>
          @if (pagesError(); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </div>
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button type="submit" form="userForm" [class]="ui.btnPrimary">
          <app-icon name="Check" [size]="14" />
          {{ user() ? 'Save changes' : 'Add user' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class UserDialogComponent implements OnInit {
  readonly ui = UI;
  private users_service = inject(UsersService);
  readonly pageList = this.users_service.PAGE_ACCESS();

  user = input<any | null>(null);
  buildings = input.required<{ id: number; name: string }[]>();
  buildingIds = signal<number[]>([]);
  save = output<UserInput>();
  cancel = output<void>();

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true }),
  });

  roles = computed<any[]>(() =>
    this.users_service
      .roles()
      .filter(
        (r: any) =>
          r.role_name !== 'super_admin' || r.role_id === this.user()?.role_id,
      ),
  );

  roleId = signal<number | null>(null);

  role = computed<any>(() =>
    this.roles().find((r: any) => r.role_id === this.roleId()),
  );

  isOwner = computed(() =>
    ['admin', 'super_admin'].includes(this.role()?.role_name),
  );
  allBuildings = signal(false);
  pages = signal<string[]>([]);
  lockRole = signal(false);
  private submitted = signal(false);

  hasFullAccess = computed(() =>
    ['admin', 'super_admin'].includes(this.role()?.role_name),
  );

  ngOnInit() {
    const u = this.user();

    console.log(u);

    if (!u) {
      if (this.roles().length) this.setRole(this.roles()[0]);
      return;
    }
    this.form.patchValue({
      name: u.name ?? '',
      phone: u.phone ?? '',
      email: u.email ?? '',
    });
    this.roleId.set(u.role_id);

    if (this.hasFullAccess()) {
      this.allBuildings.set(true);
      this.buildingIds.set([]);
      this.pages.set(this.pageList.map((p) => p.key));
    } else {
      this.allBuildings.set(u.allBuildings ?? false);
      this.buildingIds.set([...(u.buildingIds ?? [])]);
      this.pages.set([...(u.pages ?? [])]);
    }
  }

  setRole(r: any) {
    this.roleId.set(r.role_id);

    if (['admin', 'super_admin'].includes(r.role_name)) {
      this.allBuildings.set(true);
      this.buildingIds.set([]);
      this.pages.set(this.pageList.map((p) => p.key));
    } else {
      this.allBuildings.set(false);
      this.buildingIds.set([]);

      this.pages.set(this.role()?.pages);
      //this.resetPages();
    }
  }

  resetPages() {
    const p: string[] = this.role()?.pages ?? [];
    this.pages.set(p ? this.pageList.map((x: any) => x.key) : [...p]);
    console.log('resetPages: ', p, this.pages());
  }

  togglePage(key: string) {
    this.pages.update((l) =>
      l.includes(key) ? l.filter((k) => k !== key) : [...l, key],
    );
  }

  toggleBuilding(id: number) {
    this.buildingIds.update((l) =>
      l.includes(id) ? l.filter((x) => x !== id) : [...l, id],
    );
  }

  chip(on: boolean): string {
    return `rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
      on
        ? 'border-[#a8203d] bg-red-50 text-[#a8203d]'
        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
    }`;
  }

  nameError() {
    return !this.form.controls.name.value.trim() &&
      this.show(this.form.controls.name)
      ? 'Enter a name.'
      : null;
  }
  phoneError() {
    const v = (this.form.controls.phone.value ?? '').trim();
    if (!v)
      return this.show(this.form.controls.phone)
        ? 'Enter a mobile number.'
        : null;
    return /^\d{10}$/.test(v) ? null : 'Enter exactly 10 digits.';
  }
  emailError() {
    const v = this.form.controls.email.value.trim();
    if (!v)
      return this.show(this.form.controls.email) ? 'Enter an email.' : null;
    return /^\S+@\S+\.\S+$/.test(v) ? null : 'Enter a valid email.';
  }
  // buildingsError() {
  //   return !this.hasFullAccess() &&
  //     !this.allBuildings() &&
  //     !this.buildingIds().length
  //     ? 'Pick at least one building, or choose All buildings.'
  //     : null;
  // }

  pagesError() {
    return !this.hasFullAccess() && !this.pages().length
      ? 'Switch on at least one page.'
      : null;
  }

  submit() {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (
      !this.role() ||
      this.nameError() ||
      this.phoneError() ||
      this.emailError()
    )
      return;
    const v = this.form.getRawValue();
    this.save.emit({
      name: v.name.trim().replace(/\s+/g, ' '),
      phone: v.phone.trim(),
      email: v.email.trim(),
      role: this.role(),
      allBuildings: this.isOwner() || this.allBuildings(),
      buildingIds: this.buildingIds(),
      pages: this.pages() as [],
    });
  }

  private show(c: FormControl) {
    return c.touched || this.submitted();
  }
}
