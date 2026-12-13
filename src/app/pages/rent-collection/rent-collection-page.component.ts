import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  DUE_STATUS,
  DueStatus,
  DueView,
  PaymentInput,
  ReceiptView,
} from '../../models/rent.model';
import { avatarClass, initials } from '../../models/tenant.model';
import { BuildingsService } from '../../services/buildings.service';
import { RentService } from '../../services/rent.service';
import { WorkspaceService } from '../../services/workspace.service';
import {
  addMonths,
  currentMonth,
  formatDate,
  monthLabel,
} from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';
import { receiptMessage, reminderMessage } from '../../shared/messages';
import { UI } from '../../shared/ui';

// import { RaiseRentDialogComponent } from './dialogs/raise-rent-dialog.component';
import {
  PaymentResult,
  RecordPaymentDialogComponent,
} from './dialogs/record-payment-dialog.component';
import { RemindDialogComponent } from './dialogs/remind-dialog.component';
import { WhatsappDialogComponent } from '../../shared/whatsapp-dialog/whatsapp-dialog.component';
import { PaymentDoneDialogComponent } from './dialogs/payment-done-dialog.component';
import { IconComponent } from '../../icon/icon.component';
import { TenantsService } from '../../services/tenants.service';

type Tab = 'dues' | 'pending' | 'receipts';
type StatusFilter = 'all' | DueStatus;
type Dialog = 'pay' | 'remind' | null;

interface WhatsAppTarget {
  heading: string;
  mobile: string;
  message: string;
  dueId?: number;
  paymentId?: number;
}

const TONES = {
  violet: { chip: 'bg-violet-50 text-violet-600', circle: 'bg-violet-50' },
  emerald: { chip: 'bg-emerald-50 text-emerald-600', circle: 'bg-emerald-50' },
  red: { chip: 'bg-red-50 text-red-600', circle: 'bg-red-50' },
  orange: { chip: 'bg-orange-50 text-orange-600', circle: 'bg-orange-50' },
};

const natural = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true });
const sum = (list: DueView[], pick: (v: DueView) => number) =>
  list.reduce((s, v) => s + pick(v), 0);

@Component({
  selector: 'app-rent-collection-page',
  standalone: true,
  imports: [
    RecordPaymentDialogComponent,
    RemindDialogComponent,
    WhatsappDialogComponent,
    PaymentDoneDialogComponent,
    IconComponent,
  ],
  templateUrl: './rent-collection-page.component.html',
})
export class RentCollectionPageComponent {
  rent_service = inject(RentService);
  building_service = inject(BuildingsService);
  workspace = inject(WorkspaceService);
  private router = inject(Router);
  tenants_service = inject(TenantsService);

  readonly ui = UI;
  readonly status = DUE_STATUS;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly monthLabel = monthLabel;
  readonly initials = initials;
  readonly avatar = avatarClass;

  readonly tabs: { value: Tab; label: string }[] = [
    { value: 'dues', label: "This month's dues" },
    { value: 'pending', label: 'Pending, all months' },
    { value: 'receipts', label: 'Receipts' },
  ];
  readonly filters: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'due', label: 'Due' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'partial', label: 'Partial' },
    { value: 'paid', label: 'Paid' },
  ];
  readonly dueHeaders = [
    { label: 'Tenant', align: 'text-left' },
    { label: 'Unit', align: 'text-left' },
    { label: 'Month', align: 'text-left' },
    { label: 'For', align: 'text-left' },
    { label: 'Due', align: 'text-left' },
    { label: 'Rent', align: 'text-right' },
    { label: 'Maintenance', align: 'text-right' },
    { label: 'Parking', align: 'text-right' },
    { label: 'Deposit', align: 'text-right' },
    { label: 'Amount', align: 'text-right' },
    { label: 'Balance', align: 'text-right' },
    { label: 'Status', align: 'text-left' },
    { label: 'Receipt', align: 'text-right' },
    { label: '', align: 'text-right' },
  ];
  readonly receiptHeaders = [
    { label: 'Receipt', align: 'text-left' },
    { label: 'Paid on', align: 'text-left' },
    { label: 'Tenant', align: 'text-left' },
    { label: 'Unit', align: 'text-left' },
    { label: 'For', align: 'text-left' },
    { label: 'Mode', align: 'text-left' },
    { label: 'Amount', align: 'text-right' },
    { label: '', align: 'text-right' },
  ];

  recordingPayment = signal(false);
  tab = signal<Tab>('dues');
  month = signal(currentMonth());
  statusFilter = signal<StatusFilter>('all');
  query = signal('');
  dialog = signal<Dialog>(null);
  payTarget = signal<DueView | null>(null);
  doneId = signal<number | null>(null);
  done = computed(() => {
    const id = this.doneId();
    return id
      ? this.rent_service.receipts().find((r) => r.payment.id === id)
      : undefined;
  });
  wa = signal<WhatsAppTarget | null>(null);
  message = signal<{ text: string; kind: 'ok' | 'error' } | null>(null);

  months = computed(() => {
    const now = currentMonth();
    return Array.from({ length: 14 }, (_, i) => {
      const value = addMonths(now, 1 - i);
      return { value, label: monthLabel(value) };
    });
  });

  selectedBuildingName = computed(() => {
    const id = this.workspace.buildingFilter();
    return id
      ? (this.building_service.buildings().find((b) => b.id === id)?.name ??
          null)
      : null;
  });

  private scoped = computed(() => {
    const id = this.workspace.buildingFilter();
    const all = this.rent_service.views();
    return id ? all.filter((v) => v.due.buildingId === id) : all;
  });

  private monthViews = computed(() =>
    this.scoped().filter((v) => v.due.month === this.month()),
  );

  stats = computed(() => {
    const list = this.monthViews();
    const raised = sum(list, (v) => v.due.amount);
    const collected = sum(list, (v) => v.paid);
    const older = sum(
      this.scoped().filter((v) => v.due.month < this.month()),
      (v) => v.balance,
    );
    const overdue = list.filter((v) => v.status === 'overdue').length;
    const partial = list.filter((v) => v.status === 'partial').length;
    return [
      {
        label: 'Raised',
        value: formatInr(raised, true),
        sub: `${list.length} ${list.length === 1 ? 'due' : 'dues'}`,
        subClass: 'text-gray-400',
        icon: 'FileText',
        ...TONES.violet,
      },
      {
        label: 'Collected',
        value: formatInr(collected, true),
        sub: `${list.filter((v) => v.status === 'paid').length} paid in full`,
        subClass: 'text-gray-400',
        icon: 'Check',
        ...TONES.emerald,
      },
      {
        label: 'Pending this month',
        value: formatInr(raised - collected, true),
        sub: `${overdue} overdue, ${partial} part paid`,
        subClass: 'font-semibold text-red-600',
        icon: 'Bell',
        ...TONES.red,
      },
      {
        label: 'Older months pending',
        value: formatInr(older, true),
        sub: '',
        subClass: '',
        icon: 'Clock',
        ...TONES.orange,
      },
    ];
  });

  rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const pending = this.tab() === 'pending';
    let list = pending
      ? this.scoped().filter((v) => v.balance > 0)
      : this.monthViews();
    if (!pending && this.statusFilter() !== 'all')
      list = list.filter((v) => v.status === this.statusFilter());
    if (q)
      list = list.filter((v) =>
        `${v.tenantName} ${v.unitNumber} ${v.mobile}`.toLowerCase().includes(q),
      );
    return [...list].sort(
      (a, b) =>
        (pending ? a.due.month.localeCompare(b.due.month) : 0) ||
        a.buildingName.localeCompare(b.buildingName) ||
        natural(a.unitNumber, b.unitNumber),
    );
  });

  receiptRows = computed(() => {
    const id = this.workspace.buildingFilter();
    const q = this.query().trim().toLowerCase();
    return this.rent_service
      .receipts()
      .filter((r) => !id || r.payment.buildingId === id)
      .filter((r) => r.payment.paidOn.slice(0, 7) === this.month())
      .filter(
        (r) =>
          !q ||
          `${r.tenantName} ${r.unitNumber} ${r.payment.receiptNo}`
            .toLowerCase()
            .includes(q),
      )
      .sort(
        (a, b) =>
          b.payment.paidOn.localeCompare(a.payment.paidOn) ||
          b.payment.receiptNo.localeCompare(a.payment.receiptNo),
      );
  });

  remindTargets = computed(() => this.rows().filter((v) => v.balance > 0));

  ngOnInit() {
    if (!this.building_service.buildings().length)
      this.building_service.getBuildings();
    this.tenants_service.load();
    this.rent_service.load();
  }

  tabClass(value: Tab): string {
    return `border-b-2 px-1 pb-2.5 text-xs font-semibold transition-colors ${
      this.tab() === value
        ? 'border-[#a8203d] text-gray-900'
        : 'border-transparent text-gray-500 hover:text-gray-800'
    }`;
  }

  filterClass(value: StatusFilter): string {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
      this.statusFilter() === value
        ? 'bg-white text-gray-900 shadow-sm'
        : 'text-gray-500 hover:text-gray-800'
    }`;
  }

  onSearch(e: Event) {
    this.query.set((e.target as HTMLInputElement).value);
  }

  // ---------- actions ----------

  // async onRaise(month: string) {
  //   try {
  //     const r = await this.rent_service.raiseRent(
  //       month,
  //       this.workspace.buildingFilter(),
  //     );
  //     this.month.set(month);
  //     this.tab.set('dues');
  //     this.dialog.set(null);
  //     this.notify(
  //       `Rent raised for ${r.created} ${r.created === 1 ? 'tenant' : 'tenants'} for ${monthLabel(month)}.`,
  //     );
  //   } catch (e: any) {
  //     this.notify(e.error?.detail ?? 'Could not raise rent', 'error');
  //   }
  // }

  async onPay(result: PaymentResult) {
    if (this.recordingPayment()) return;

    const target = this.payTarget();
    if (!target) return;

    this.recordingPayment.set(true);

    try {
      const payment = await this.rent_service.recordPayment(
        target.due.id,
        result.input,
        result.receipt,
      );

      this.payTarget.set(null);
      this.dialog.set(null);
      this.doneId.set(payment.id);
    } catch (e: any) {
      this.notify(
        e.error?.detail?.[0]?.msg ??
          e.error?.detail ??
          'Could not save payment',
        'error',
      );
    } finally {
      this.recordingPayment.set(false);
    }
  }

  openPay(v: DueView) {
    this.payTarget.set(v);
    this.dialog.set('pay');
  }

  openReceiptPage(paymentId: number) {
    this.doneId.set(null);
    this.router.navigate(['/r', paymentId]);
  }

  sendDoneReceipt() {
    const r = this.done();
    this.doneId.set(null);
    if (r) this.openReceipt(r);
  }

  openReminder(v: DueView) {
    this.wa.set({
      heading: 'Send reminder on WhatsApp',
      mobile: v.mobile,
      message: reminderMessage(v),
      dueId: v.due.id,
    });
  }

  openReceipt(r: ReceiptView) {
    this.wa.set({
      heading: 'Send receipt on WhatsApp',
      mobile: r.mobile,
      message: receiptMessage(r),
      paymentId: r.payment.id,
    });
  }

  onWhatsAppSent() {
    const t = this.wa();
    if (t?.dueId) this.rent_service.markReminded(t.dueId);
    if (t?.paymentId) this.rent_service.markReceiptSent(t.paymentId);
    this.wa.set(null);
  }

  private notify(text: string, kind: 'ok' | 'error' = 'ok') {
    this.message.set({ text, kind });
    setTimeout(() => this.message.set(null), 5000);
  }
}
