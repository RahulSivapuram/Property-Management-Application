import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  ExpenseStatus,
  PAYMENT_MODES,
  PaymentMode,
} from '../../../models/expense.model';
import { UI } from '../../../shared/ui';
import { todayIso } from '../../../shared/dates';
import { NumberingMode } from '../../../models/unit.model';
import { NotificationService } from '../../../services/notification.service';

export interface BuildingOption {
  id: number;
  name: string;
}

interface Form {
  buildingId: number;
  date: string;
  category: ExpenseCategory;
  amount: string;
  vendor: string;
  description: string;
  billFileName: string;
  status: ExpenseStatus;
  paidOn: string;
  paymentMode: PaymentMode;
  reference: string;
  billFile: File | null;
  removeBill: boolean;
  splitToTenants: boolean;
}

type TextField =
  | 'date'
  | 'amount'
  | 'vendor'
  | 'description'
  | 'paidOn'
  | 'reference';

const num = (s: string) => Number(s.replace(/,/g, '').trim());

@Component({
  selector: 'app-add-expense-dialog',
  standalone: true,
  templateUrl: './add-expense-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class AddExpenseDialogComponent implements OnInit {
  expense = input<Expense | null>(null);
  buildings = input.required<BuildingOption[]>();
  defaultBuildingId = input<number>(0);
  error = input<string | null>(null);
  save = output<ExpenseInput>();
  cancel = output<void>();
  notify = inject(NotificationService);

  saving = input(false);
  readonly ui = UI;
  readonly categories = EXPENSE_CATEGORIES;
  readonly modes = PAYMENT_MODES;

  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';
  readonly lbl = 'mb-1 block text-[10px] font-bold text-gray-700';
  readonly errCls = 'mt-1 text-[11px] text-red-600';

  showErrors = signal(false);
  form = signal<Form>(this.blank());

  isEdit = computed(() => this.expense() !== null);
  errs = computed(() => this.validate());

  ngOnInit() {
    const e: any = this.expense();
    if (e) {
      this.form.set({
        buildingId: e.buildingId,
        date: e.date,
        category: e.category,
        amount: String(e.amount),
        vendor: e.vendor ?? '',
        description: e.description ?? '',
        billFileName: e.billName ?? '',
        billFile: null,
        removeBill: false,
        splitToTenants: !!e.splitToTenants,
        status: e.status,
        paidOn: e.paidOn ?? todayIso(),
        paymentMode: e.paymentMode ?? 'Bank transfer',
        reference: e.reference ?? '',
      });
    } else {
      this.form.update((f) => ({
        ...f,
        buildingId: this.defaultBuildingId() || this.buildings()[0]?.id,
      }));
    }
  }

  // ---------- inputs ----------

  onText(key: TextField, e: Event) {
    this.form.update((f) => ({
      ...f,
      [key]: (e.target as HTMLInputElement).value,
    }));
  }

  onBuilding(e: Event) {
    this.form.update((f) => ({
      ...f,
      buildingId: Number((e.target as HTMLSelectElement).value),
    }));
  }

  onMode(e: Event) {
    this.form.update((f) => ({
      ...f,
      paymentMode: (e.target as HTMLSelectElement).value as PaymentMode,
    }));
  }

  setCategory(category: ExpenseCategory) {
    this.form.update((f) => ({ ...f, category }));
  }

  setStatus(status: ExpenseStatus) {
    this.form.update((f) => ({ ...f, status }));
  }

  attach(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024)
      return this.notify?.error?.('File is larger than 5 MB');
    this.form.update((f) => ({
      ...f,
      billFile: file,
      billFileName: file.name,
      removeBill: false,
    }));
  }

  removeFile() {
    this.form.update((f) => ({
      ...f,
      billFile: null,
      billFileName: '',
      removeBill: true,
    }));
  }
  setSplit(e: Event) {
    this.form.update((f) => ({
      ...f,
      splitToTenants: (e.target as HTMLInputElement).checked,
    }));
  }
  // ---------- save ----------

  submit() {
    if (this.saving()) return;

    if (Object.keys(this.errs()).length) {
      this.showErrors.set(true);
      return;
    }

    this.save.emit(this.toInput());
  }

  // ---------- internals ----------

  private blank(): Form {
    const today = todayIso();
    return {
      buildingId: 0,
      date: today,
      category: 'Maintenance',
      amount: '',
      vendor: '',
      description: '',
      billFileName: '',
      status: 'paid',
      paidOn: today,
      paymentMode: 'Bank transfer',
      reference: '',
      billFile: null,
      removeBill: false,
      splitToTenants: false,
    };
  }

  private validate(): Record<string, string> {
    const f = this.form();
    const e: Record<string, string> = {};
    if (!f.buildingId)
      e['buildingId'] = 'Pick the building this bill belongs to.';
    if (!f.date) e['date'] = 'Pick the date on the bill.';
    const amount = num(f.amount);
    if (!f.amount.trim() || !(amount > 0))
      e['amount'] = 'Enter the bill amount.';
    if (f.status === 'paid' && !f.paidOn)
      e['paidOn'] = 'Pick the date it was paid.';
    return e;
  }

  private toInput(): ExpenseInput {
    const f = this.form();
    const paid = f.status === 'paid';
    return {
      buildingId: f.buildingId,
      date: f.date,
      category: f.category,
      amount: num(f.amount),
      vendor: f.vendor.trim() || undefined,
      description: f.description.trim() || undefined,
      billFileName: f.billFileName || undefined,
      status: f.status,
      paidOn: paid ? f.paidOn : undefined,
      paymentMode: paid ? f.paymentMode : undefined,
      reference: paid ? f.reference.trim() || undefined : undefined,
      billFile: f.billFile,
      removeBill: f.removeBill,
      splitToTenants: f.splitToTenants,
    };
  }
}
