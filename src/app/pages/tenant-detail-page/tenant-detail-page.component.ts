import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import {
  DOCUMENT_CHECKLIST,
  Tenant,
  tenantMonthlyTotal,
} from '../../models/tenant.model';
import { TenantsService } from '../../services/tenants.service';
import { NotificationService } from '../../services/notification.service';
import { WhatsappDialogComponent } from '../../shared/whatsapp-dialog/whatsapp-dialog.component';
import { RentService } from '../../services/rent.service';
import { monthLabel } from '../../shared/dates';

import { formatInr } from '../../shared/inr.pipe';
import { formatDate } from '../../shared/dates';
import { UI } from '../../shared/ui';
import {
  TenantChanges,
  EditTenantDialogComponent,
} from '../tenants/dialogs/edit-tenant-dialog.component';
import {
  PendingDue,
  EndLeaseDialogComponent,
  TenantExpenseInput,
} from '../end-lease-dialog/end-lease-dialog.component';

@Component({
  selector: 'app-tenant-detail-page',
  standalone: true,
  imports: [
    WhatsappDialogComponent,
    EditTenantDialogComponent,
    EndLeaseDialogComponent,
  ],
  templateUrl: './tenant-detail-page.component.html',
})
export class TenantDetailPageComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notify = inject(NotificationService);
  tenants_service = inject(TenantsService);

  refundMode = signal('Cash');
  refundRef = signal('');
  readonly refundModes = ['Cash', 'UPI', 'Bank transfer'];

  updatingTenant = signal(false);
  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly total = tenantMonthlyTotal;
  readonly checklist = DOCUMENT_CHECKLIST;
  readonly pill = {
    active: 'bg-emerald-50 text-emerald-600',
    draft: 'bg-amber-50 text-amber-600',
    ended: 'bg-gray-100 text-gray-500',
  } as Record<string, string>;

  private id = toSignal(
    this.route.paramMap.pipe(map((p) => Number(p.get('id')))),
  );
  loaded = signal(false);
  busy = signal(false);
  whatsapp = signal<{ mobile: string; message: string } | null>(null);

  tenant = computed<Tenant | null>(
    () =>
      this.tenants_service.tenants().find((t) => t.id === this.id()) ?? null,
  );

  depositPending = computed(() => {
    const t: any = this.tenant();
    return t ? Math.max(0, t.securityDeposit - t.depositReceived) : 0;
  });

  depositReceipt = computed(() => {
    const documents = (this.tenant() as any)?.documents ?? [];

    return (
      documents.find((d: any) => d.key === 'deposit_receipt' && d.hasFile) ??
      null
    );
  });

  daysLeft = computed(() => {
    const t: any = this.tenant();
    if (!t?.leaseEnd) return null;
    return Math.ceil(
      (new Date(t.leaseEnd).getTime() - Date.now()) / 86_400_000,
    );
  });

  leaseNote = computed(() => {
    const d = this.daysLeft();
    if (d === null) return '';
    if (d < 0) return `Ended ${-d} days ago`;
    return d <= 60 ? `Ends in ${d} days` : `${d} days left`;
  });

  docs = computed(() => {
    const got = new Map(
      ((this.tenant() as any)?.documents ?? []).map((d: any) => [d.key, d]),
    );
    return this.checklist.map((c) => ({ ...c, doc: got.get(c.key) as any }));
  });

  docsReceived = computed(
    () => this.docs().filter((d) => d.doc?.received).length,
  );

  private rent_service = inject(RentService);
  endOpen = signal(false);
  checking = signal(false);

  pendingDues = computed<PendingDue[]>(() =>
    this.rent_service
      .views()
      .filter((v) => v.due.tenantId === this.id() && v.balance > 0)
      .sort((a, b) => a.due.month.localeCompare(b.due.month))
      .map((v) => ({
        id: v.due.id,
        month: monthLabel(v.due.month),
        kind: v.due.kind,
        dueDate: v.due.dueDate,
        balance: v.balance,
      })),
  );

  raisedCount = computed(
    () =>
      this.rent_service.views().filter((v) => v.due.tenantId === this.id())
        .length,
  );

  async ngOnInit() {
    if (!this.tenants_service.tenants().length)
      await this.tenants_service.load();
    this.loaded.set(true);
  }

  back() {
    this.router.navigate(['/tenants']);
  }

  async activate() {
    const t = this.tenant();
    if (!t) return;
    this.busy.set(true);
    try {
      await this.tenants_service.activate(t.id);
      this.notify.success('Tenant activated');
    } catch (e: any) {
      this.notify.error(e.error?.detail ?? 'Could not activate the tenant.');
    } finally {
      this.busy.set(false);
    }
  }

  openWhatsapp() {
    const t = this.tenant();
    if (!t) return;
    const lines = [`Hello ${t.name},`, ''];
    if (t.pendingAmount > 0)
      lines.push(
        `This is a gentle reminder that ${formatInr(t.pendingAmount)} is pending for ${t.unitNumber}, ${t.buildingName}. Please pay at your earliest convenience.`,
        '',
        'Thank you.',
      );
    this.whatsapp.set({ mobile: t.mobile, message: lines.join('\n') });
  }

  async endLease() {
    this.endOpen.set(true);
    this.checking.set(true);
    try {
      await Promise.all([this.rent_service.load(), this.loadSettlement()]);
    } catch {
      this.endOpen.set(false);
      this.notify.error('Could not check the rent dues.');
    } finally {
      this.checking.set(false);
    }
  }

  async confirmEnd() {
    const t = this.tenant();
    if (
      !t ||
      this.pendingDues().length ||
      this.depositPending() > 0 ||
      (this.settlement()?.owed ?? 0) > 0
    )
      return;
    this.busy.set(true);
    try {
      const r = await this.tenants_service.endLease(t.id);
      this.endOpen.set(false);
      this.notify.success(`Lease ended. Refund ${formatInr(r.refund)}`);
    } catch (e: any) {
      this.notify.error(e.error?.detail ?? 'Could not end the lease.');
      await Promise.all([this.rent_service.load(), this.loadSettlement()]);
    } finally {
      this.busy.set(false);
    }
  }

  goToRent() {
    this.router.navigate(['/rent-collection']); // change to your actual route path
  }

  initials(name: string) {
    const w = name.trim().split(/\s+/).filter(Boolean);
    return (
      w.length > 1 ? w[0][0] + w[1][0] : name.trim().slice(0, 2)
    ).toUpperCase();
  }

  async upload(key: string, e: Event) {
    const el = e.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    const t = this.tenant();
    if (!file || !t) return;
    if (file.size > 5 * 1024 * 1024)
      return this.notify.error('File is larger than 5 MB.');
    try {
      await this.tenants_service.uploadDocument(t.id, key, file);
      await this.tenants_service.load();
      this.notify.success('Document uploaded');
    } catch (err: any) {
      this.notify.error(err.error?.detail ?? 'Upload failed.');
    }
  }

  async viewDoc(key: string) {
    const t = this.tenant();
    if (t)
      try {
        await this.tenants_service.openDocument(t.id, key);
      } catch {
        this.notify.error('Could not open the file.');
      }
  }

  async removeDoc(key: string) {
    const t = this.tenant();
    if (!t || !confirm('Remove this file?')) return;
    try {
      await this.tenants_service.removeDocumentFile(t.id, key);
      await this.tenants_service.load();
    } catch (err: any) {
      this.notify.error(err.error?.detail ?? 'Could not remove the file.');
    }
  }

  editing = signal(false);
  dialogError = signal<string | null>(null);

  openEdit() {
    this.dialogError.set(null);
    this.editing.set(true);
  }

  async onEdit(changes: TenantChanges) {
    if (this.updatingTenant()) return;

    const t = this.tenant();
    if (!t) return;

    this.updatingTenant.set(true);

    try {
      await this.tenants_service.updateTenant(t.id, changes);
      await this.tenants_service.load();
      await this.rent_service.load();

      this.editing.set(false);
      this.notify.success('Tenant updated successfully');
    } catch (e: any) {
      console.error('onEdit:', e);

      const detail = e?.error?.detail;
      this.notify.error('Tenant Update Failed');
      this.dialogError.set(
        Array.isArray(detail)
          ? detail.map((x: any) => x.msg).join(', ')
          : (detail ?? 'Could not update the tenant.'),
      );
    } finally {
      this.updatingTenant.set(false);
    }
  }

  settlement = signal<any>(null);

  async loadSettlement() {
    const t = this.tenant();
    if (t) this.settlement.set(await this.tenants_service.getSettlement(t.id));
  }

  async onAddTenantExpense(e: TenantExpenseInput) {
    const t = this.tenant();
    if (!t) return;
    try {
      await this.tenants_service.addTenantExpense(t.id, e);
      await this.loadSettlement();
      this.notify.success('Expense added');
    } catch (err: any) {
      this.notify.error(
        err.error?.detail?.[0]?.msg ??
          err.error?.detail ??
          'Could not add the expense.',
      );
    }
  }

  async markRefundPaid() {
    const t = this.tenant();
    if (!t) return;
    this.busy.set(true);
    try {
      await this.tenants_service.refundPaid(t.id, {
        mode: this.refundMode(),
        reference: this.refundRef().trim() || null,
      });
      this.notify.success('Refund recorded');
    } catch (e: any) {
      this.notify.error(e.error?.detail ?? 'Could not record the refund.');
    } finally {
      this.busy.set(false);
    }
  }

  async onPayExtra(p: {
    amount: number;
    mode: string;
    reference: string | null;
  }) {
    const t = this.tenant();
    if (!t) return;
    try {
      await this.tenants_service.payExtra(t.id, p);
      await this.loadSettlement();
      this.notify.success('Payment recorded');
    } catch (err: any) {
      this.notify.error(
        err.error?.detail?.[0]?.msg ??
          err.error?.detail ??
          'Could not record the payment.',
      );
    }
  }

  editDeposit() {
    this.endOpen.set(false);
    this.openEdit();
  }
}
