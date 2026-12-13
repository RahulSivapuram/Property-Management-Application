import { Component, computed, inject, signal } from '@angular/core';
import {
  Tenant,
  TenantStatus,
  tenantMonthlyTotal,
} from '../../models/tenant.model';
import { BuildingsService } from '../../services/buildings.service';
import { TenantsService } from '../../services/tenants.service';
import { UnitsService } from '../../services/units.service';
import { WorkspaceService } from '../../services/workspace.service';
import { WhatsappDialogComponent } from '../../shared/whatsapp-dialog/whatsapp-dialog.component';
import { formatInr } from '../../shared/inr.pipe';

import {
  AddTenantDialogComponent,
  AddTenantResult,
  VacantUnitOption,
} from './dialogs/add-tenant-dialog.component';
import { UI } from '../../shared/ui';
import { formatDate } from '../../shared/dates';
import { IconComponent } from '../../icon/icon.component';
import { NotificationService } from '../../services/notification.service';
import { Router } from '@angular/router';

type StatusFilter = 'all' | TenantStatus;

const STATUS_PILL: Record<TenantStatus, { label: string; cls: string }> = {
  active: { label: 'Active', cls: 'bg-emerald-50 text-emerald-600' },
  draft: { label: 'Draft', cls: 'bg-amber-50 text-amber-600' },
  ended: { label: 'Ended', cls: 'bg-gray-100 text-gray-500' },
};

/** Round avatar colours. Written out in full so Tailwind can see every class. */
const AVATARS = [
  'bg-blue-600',
  'bg-rose-600',
  'bg-pink-600',
  'bg-orange-500',
  'bg-violet-600',
  'bg-teal-600',
  'bg-indigo-600',
  'bg-red-600',
];

interface WhatsappDraft {
  mobile: string;
  message: string;
}

@Component({
  selector: 'app-tenants-page',
  standalone: true,
  imports: [AddTenantDialogComponent, WhatsappDialogComponent, IconComponent],
  templateUrl: './tenants-page.component.html',
})
export class TenantsPageComponent {
  building_service = inject(BuildingsService);
  units_service = inject(UnitsService);
  tenants_service = inject(TenantsService);
  workspace = inject(WorkspaceService);
  notify = inject(NotificationService);
  private router = inject(Router);

  addingTenant = signal(false);

  openTenant(id: number) {
    this.router.navigate(['/tenants', id]);
  }
  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly total = tenantMonthlyTotal;
  readonly pill = STATUS_PILL;
  readonly filters: { value: StatusFilter; label: string }[] = [
    { value: 'active', label: 'Active' },
    { value: 'draft', label: 'Draft' },
    { value: 'ended', label: 'Ended' },
    { value: 'all', label: 'All' },
  ];
  readonly headers = [
    { label: 'Tenant', align: 'text-left' },
    { label: 'Unit', align: 'text-left' },
    { label: 'Rent', align: 'text-right' },
    { label: 'Lease', align: 'text-left' },
    { label: 'Pending', align: 'text-right' },
    { label: 'Status', align: 'text-left' },
  ];

  query = signal('');
  status = signal<StatusFilter>('active');
  dialog = signal<'add' | null>(null);
  whatsapp = signal<WhatsappDraft | null>(null);
  dialogError = signal<string | null>(null);
  notice = signal<string | null>(null);

  selectedBuilding = computed(() => {
    const id = this.workspace.buildingFilter();
    return id
      ? (this.building_service.buildings().find((b) => b.id === id) ?? null)
      : null;
  });

  private scoped = computed(() => {
    const id = this.workspace.buildingFilter();
    const list = this.tenants_service.tenants();
    return id ? list.filter((t) => t.buildingId === id) : list;
  });

  counts = computed(() => {
    const list = this.scoped();
    return {
      total: list.length,
      active: list.filter((t) => t.status === 'active').length,
      draft: list.filter((t) => t.status === 'draft').length,
      ended: list.filter((t) => t.status === 'ended').length,
    };
  });

  subtitle = computed(() => {
    const c = this.counts();
    const d = c.draft ? `, ${c.draft} draft${c.draft === 1 ? '' : 's'}` : '';
    return `${c.active} active tenant${c.active === 1 ? '' : 's'}${d}.`;
  });

  rows = computed(() => {
    const status = this.status();
    const q = this.query().trim().toLowerCase();
    return this.scoped()
      .filter((t) => status === 'all' || t.status === status)
      .map((t) => ({ tenant: t, unit: t.unitNumber, building: t.buildingName }))
      .filter((r) => !q || this.haystack(r.tenant, r.unit).includes(q))
      .sort((a, b) => a.tenant.name.localeCompare(b.tenant.name));
  });

  vacantOptions = computed<VacantUnitOption[]>(() => {
    const b = this.selectedBuilding();
    if (!b) return [];
    return this.units_service
      .unitsOf(b.id)
      .filter((u) => u.status === 'vacant')
      .sort(
        (x, y) =>
          x.floorLevel - y.floorLevel ||
          x.number.localeCompare(y.number, undefined, { numeric: true }),
      )
      .map((unit) => ({ unit, building: b.name }));
  });

  ngOnInit() {
    if (!this.building_service.buildings().length)
      this.building_service.getBuildings();
    this.units_service.load();
    this.tenants_service.load();
  }

  onSearch(e: Event) {
    this.query.set((e.target as HTMLInputElement).value);
  }

  tabClass(value: StatusFilter): string {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
      this.status() === value
        ? 'bg-white text-gray-900 shadow-sm'
        : 'text-gray-500 hover:text-gray-800'
    }`;
  }

  initials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const letters =
      words.length > 1 ? words[0][0] + words[1][0] : name.trim().slice(0, 2);
    return letters.toUpperCase();
  }

  avatarClass(name: string): string {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return AVATARS[h % AVATARS.length];
  }

  openAdd() {
    this.dialogError.set(null);
    this.dialog.set('add');
  }

  endLease(t: Tenant) {
    if (confirm(`End the lease of ${t.name}? The unit becomes vacant.`)) {
      this.run(() => this.tenants_service.endLease(t.id));
    }
  }

  openWhatsapp(t: Tenant, unit: any, building: string) {
    const lines = [`Hello ${t.name},`, ''];
    if (t.pendingAmount > 0) {
      lines.push(
        `This is a gentle reminder that ${formatInr(t.pendingAmount)} is pending for ${unit}, ${building}. ` +
          'Please pay at your earliest convenience.',
        '',
        'Thank you.',
      );
    }
    this.whatsapp.set({ mobile: t.mobile, message: lines.join('\n') });
  }

  async onAdd(r: AddTenantResult) {
    if (this.addingTenant()) return;

    this.addingTenant.set(true);
    const failed: string[] = [];
    try {
      const res = await this.tenants_service.addTenant(r.input, r.activate);
      for (const [key, file] of Object.entries(r.files)) {
        try {
          await this.tenants_service.uploadDocument(res.id, key, file);
        } catch {
          failed.push(file.name);
        }
      }

      // Upload security deposit receipt
      if (r.depositReceipt) {
        try {
          await this.tenants_service.uploadDocument(
            res.id,
            'deposit_receipt',
            r.depositReceipt,
          );
        } catch {
          failed.push(r.depositReceipt.name);
        }
      }

      await this.tenants_service.load();
      failed.length
        ? this.notify.error(
            `Tenant created, but these files did not upload: ${failed.join(', ')}. Add them on the tenant page.`,
          )
        : this.notify.success('Tenant Created Successfully');
    } catch (e: any) {
      this.dialogError.set(
        e.error?.detail?.[0]?.msg ??
          e.error?.detail ??
          'Could not save the tenant.',
      );
      return;
    } finally {
      this.addingTenant.set(false);
    }
    this.dialog.set(null);
    this.status.set(r.activate ? 'active' : 'draft');
  }

  activate(t: Tenant) {
    return this.run(() => this.tenants_service.activate(t.id));
  }

  private async run(action: () => Promise<unknown>) {
    this.notice.set(null);
    try {
      await action();
    } catch (e: any) {
      this.notice.set(e.error?.detail ?? 'Something went wrong.');
    }
  }

  private haystack(t: Tenant, unit: string): string {
    return [t.name, t.mobile, unit].filter(Boolean).join(' ').toLowerCase();
  }
}
