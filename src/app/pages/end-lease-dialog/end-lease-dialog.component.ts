import { Component, input, output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatInr } from '../../shared/inr.pipe';
import { formatDate } from '../../shared/dates';
import { UI } from '../../shared/ui';
import { AuthService } from '../../services/auth.service';

export interface PendingDue {
  id: number;
  month: string;
  kind: string;
  dueDate: string;
  balance: number;
}

export interface TenantExpenseInput {
  category: string;
  description: string;
  amount: number;
  receipt: File | null;
}

@Component({
  selector: 'app-end-lease-dialog',
  standalone: true,
  imports: [ReactiveFormsModule],
  host: { '(document:keydown.escape)': 'cancel.emit()' },
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-lease-title"
    >
      <div
        class="flex max-h-[92vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div class="flex items-start justify-between px-5 pt-5">
          <div>
            <h2 id="end-lease-title" class="text-sm font-bold text-gray-900">
              End lease: {{ name() }}
            </h2>
            <p class="mt-0.5 text-[11px] text-gray-500">{{ unit() }}</p>
          </div>

          <button
            type="button"
            aria-label="Close"
            class="-mr-1 rounded-md px-2 text-lg leading-none text-gray-400 hover:text-gray-700"
            (click)="cancel.emit()"
          >
            ×
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-5 py-5">
          @if (addingExpense()) {
            <!-- ADD EXPENSE FORM (unchanged) -->
            <form [formGroup]="expenseForm" (ngSubmit)="saveExpense()">
              <div class="mb-4">
                <h3 class="text-sm font-semibold text-gray-900">
                  Add tenant expense
                </h3>
                <p class="mt-1 text-[11px] text-gray-500">
                  Record any damage, cleaning or other charges payable by the
                  tenant.
                </p>
              </div>

              <div class="mb-3">
                <label class="mb-1 block text-xs font-semibold text-gray-700">
                  Expense category *
                </label>
                <input
                  type="text"
                  formControlName="category"
                  placeholder="e.g. Repair, Cleaning, Painting..."
                  maxlength="80"
                  class="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-gray-400"
                />
                @if (
                  expenseForm.controls.category.touched &&
                  expenseForm.controls.category.invalid
                ) {
                  <p class="mt-1 text-[10px] text-red-500">
                    Please enter an expense category.
                  </p>
                }
              </div>

              <div class="mb-3">
                <label class="mb-1 block text-xs font-semibold text-gray-700">
                  Description *
                </label>
                <textarea
                  formControlName="description"
                  rows="3"
                  placeholder="Describe the damage or expense..."
                  class="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-gray-400"
                ></textarea>
                @if (
                  expenseForm.controls.description.touched &&
                  expenseForm.controls.description.invalid
                ) {
                  <p class="mt-1 text-[10px] text-red-500">
                    Enter a description (maximum 500 characters).
                  </p>
                }
              </div>

              <div class="mb-3">
                <label class="mb-1 block text-xs font-semibold text-gray-700">
                  Expense amount (₹) *
                </label>
                <input
                  type="number"
                  formControlName="amount"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  class="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-gray-400"
                />
                @if (
                  expenseForm.controls.amount.touched &&
                  expenseForm.controls.amount.invalid
                ) {
                  <p class="mt-1 text-[10px] text-red-500">
                    Enter an amount greater than zero.
                  </p>
                }
              </div>

              <div class="mb-4">
                <label class="mb-1 block text-xs font-semibold text-gray-700">
                  Attach receipt
                  <span class="font-normal text-gray-400">(Optional)</span>
                </label>
                <label
                  class="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-5 text-center hover:bg-gray-100"
                >
                  <span class="text-xl text-gray-400">↑</span>
                  <span class="mt-1 text-xs font-semibold text-gray-700">
                    Click to upload receipt
                  </span>
                  <span class="mt-1 text-[10px] text-gray-400">
                    PDF, JPG or PNG · Maximum 5 MB
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    class="hidden"
                    (change)="onReceiptSelected($event)"
                  />
                </label>
                @if (receiptFile) {
                  <div
                    class="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2"
                  >
                    <span class="truncate text-[11px] text-emerald-700">
                      {{ receiptFile.name }}
                    </span>
                    <button
                      type="button"
                      class="ml-2 text-xs text-red-500"
                      (click)="removeReceipt()"
                    >
                      Remove
                    </button>
                  </div>
                }
                @if (receiptError) {
                  <p class="mt-1 text-[10px] text-red-500">
                    {{ receiptError }}
                  </p>
                }
              </div>

              <div class="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  [class]="ui.btn"
                  (click)="closeExpenseForm()"
                >
                  Back
                </button>
                <button
                  type="submit"
                  [class]="ui.btnPrimary"
                  [disabled]="savingExpense"
                >
                  {{ savingExpense ? 'Saving...' : 'Save Expense' }}
                </button>
              </div>
            </form>
          } @else {
            <!-- RENT SECTION -->
            @if (checking()) {
              <p class="py-8 text-center text-xs text-gray-400">
                Checking rent dues...
              </p>
            } @else if (!dues().length) {
              @if (raisedCount() > 0) {
                <div
                  class="rounded-lg bg-emerald-50 px-3 py-3 text-xs text-emerald-700"
                >
                  <p class="font-semibold">All raised rent is paid.</p>
                  <p class="mt-0.5 text-[11px]">No pending rent dues.</p>
                </div>
              } @else {
                <div
                  class="rounded-lg bg-gray-50 px-3 py-3 text-xs text-gray-600"
                >
                  <p class="font-semibold text-gray-800">
                    No rent has been raised for this tenant yet.
                  </p>
                  <p class="mt-0.5 text-[11px]">
                    There are no rent dues to clear.
                  </p>
                </div>
              }
            } @else {
              <div
                class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
                role="alert"
              >
                Rent is still pending. Clear all dues before ending this lease.
              </div>

              <ul
                class="divide-y divide-gray-100 rounded-lg border border-gray-100 text-xs"
              >
                @for (d of dues(); track d.id) {
                  <li class="flex items-center justify-between gap-3 px-3 py-2">
                    <span>
                      <span class="block font-semibold text-gray-900">
                        {{ d.month }}
                        <span class="font-normal text-gray-400">
                          · {{ d.kind }}
                        </span>
                      </span>
                      <span class="block text-[10px] text-gray-400">
                        Due {{ formatDate(d.dueDate) }}
                      </span>
                    </span>
                    <span class="font-bold tabular-nums text-red-600">
                      {{ formatInr(d.balance) }}
                    </span>
                  </li>
                }
              </ul>

              <p
                class="mt-3 flex justify-between text-xs font-bold text-gray-900"
              >
                <span>Total pending</span>
                <span class="tabular-nums text-red-600">
                  {{ formatInr(total()) }}
                </span>
              </p>
            }

            <!-- DEPOSIT SETTLEMENT (replaces the old deposit message) -->
            @if (!checking() && settlement(); as s) {
              <div class="mt-3 rounded-lg border border-gray-100 p-3 text-xs">
                <p class="mb-2 font-bold text-gray-900">
                  Security deposit settlement
                </p>

                @if (depositPending() > 0) {
                  <div
                    class="mb-2 flex items-center justify-between gap-2 rounded bg-amber-50 px-2 py-1.5 text-[11px] text-amber-700"
                  >
                    <span>
                      {{ formatInr(depositPending()) }} of
                      {{ formatInr(securityDeposit()) }} deposit is not received
                      yet.
                    </span>
                    <button
                      type="button"
                      class="font-semibold underline"
                      (click)="editDeposit.emit()"
                    >
                      Update deposit
                    </button>
                  </div>
                }

                <p class="flex justify-between text-gray-700">
                  <span>Deposit received</span>
                  <span class="tabular-nums">{{
                    formatInr(depositReceived())
                  }}</span>
                </p>
                @for (e of s.expenses; track e.id) {
                  <p class="flex justify-between text-gray-500">
                    <span class="truncate pr-2">− {{ e.category }}</span>
                    <span class="tabular-nums">{{ formatInr(e.amount) }}</span>
                  </p>
                }
                <p
                  class="mt-2 flex justify-between border-t border-gray-100 pt-2 font-bold text-gray-900"
                >
                  <span>Refund to tenant</span>
                  <span class="tabular-nums text-emerald-600">{{
                    formatInr(s.refund)
                  }}</span>
                </p>

                @for (p of s.payments; track p.id) {
                  <p
                    class="mt-1 flex justify-between text-[11px] text-emerald-700"
                  >
                    <span>Extra paid by tenant ({{ p.mode }})</span>
                    <span class="tabular-nums">{{ formatInr(p.amount) }}</span>
                  </p>
                }

                @if (s.owed > 0) {
                  <div class="mt-3 rounded bg-red-50 p-2">
                    <p class="mb-2 text-[11px] font-medium text-red-700">
                      Expenses exceed the deposit. Tenant must pay
                      {{ formatInr(s.owed) }} before the lease can end.
                    </p>
                    <div class="flex gap-2">
                      <select
                        class="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[11px]"
                        (change)="
                          payMode.set($any($event.target).value);
                          cashError.set('')
                        "
                      >
                        @for (m of modes; track m) {
                          <option [value]="m">{{ m }}</option>
                        }
                      </select>

                      @if (cashError()) {
                        <p
                          class="mt-2 text-[10px] font-medium text-red-600"
                          role="alert"
                        >
                          {{ cashError() }}
                        </p>
                      }
                      <input
                        type="text"
                        placeholder="Reference (optional)"
                        [value]="payRef()"
                        (input)="payRef.set($any($event.target).value)"
                        class="min-w-0 flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[11px]"
                      />
                    </div>
                    <button
                      type="button"
                      [class]="ui.btnPrimary"
                      class="mt-2 w-full"
                      (click)="submitExtra()"
                    >
                      Record {{ formatInr(s.owed) }} received
                    </button>
                  </div>
                }
              </div>
            }
          }
        </div>

        @if (!addingExpense()) {
          <div
            class="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-3"
          >
            <button
              type="button"
              [class]="ui.btnPrimary"
              [disabled]="checking()"
              (click)="openExpenseForm()"
            >
              Add Expense
            </button>

            <button type="button" [class]="ui.btn" (click)="cancel.emit()">
              Cancel
            </button>

            @if (!checking() && dues().length) {
              <button
                type="button"
                [class]="ui.btnPrimary"
                (click)="collect.emit()"
              >
                Go to rent collection
              </button>
            } @else {
              <button
                type="button"
                [class]="ui.btnPrimary"
                [disabled]="blocked()"
                (click)="confirm.emit()"
              >
                End lease
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class EndLeaseDialogComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  name = input.required<string>();
  unit = input.required<string>();
  dues = input.required<PendingDue[]>();
  raisedCount = input(0);
  depositPending = input(0);
  checking = input(false);
  busy = input(false);
  securityDeposit = input(0);
  confirm = output<void>();
  collect = output<void>();
  cancel = output<void>();
  cashError = signal('');

  addExpense = output<TenantExpenseInput>();

  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;

  addingExpense = signal(false);
  savingExpense = false;

  receiptFile: File | null = null;
  receiptError = '';

  expenseForm = this.fb.nonNullable.group({
    category: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', [Validators.required, Validators.maxLength(500)]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
  });

  depositReceived = input(0);
  settlement = input<{
    expenses: { id: number; category: string; amount: number }[];
    payments: { id: number; amount: number; mode: string }[];
    spent: number;
    extraPaid: number;
    owed: number;
    refund: number;
  } | null>(null);
  payExtra = output<{
    amount: number;
    mode: string;
    reference: string | null;
  }>();
  editDeposit = output<void>();

  modes = ['Cash', 'UPI', 'Bank transfer', 'Cheque'];
  payMode = signal('Cash');
  payRef = signal('');
  owed = () => this.settlement()?.owed ?? 0;
  blocked = () =>
    this.checking() ||
    this.busy() ||
    this.dues().length > 0 ||
    this.depositPending() > 0 ||
    this.owed() > 0;

  total = () => this.dues().reduce((s, d) => s + d.balance, 0);

  openExpenseForm() {
    this.addingExpense.set(true);
  }

  submitExtra() {
    if (this.payMode() === 'Cash' && !this.canUseCash()) {
      this.cashError.set(
        'Only Admin and Super Admin can record cash payments.',
      );
      return;
    }

    this.cashError.set('');

    this.payExtra.emit({
      amount: this.owed(),
      mode: this.payMode(),
      reference: this.payRef().trim() || null,
    });

    this.payRef.set('');
  }

  closeExpenseForm() {
    this.addingExpense.set(false);
    this.expenseForm.reset({
      category: '',
      description: '',
      amount: 0,
    });
    this.removeReceipt();
  }

  onReceiptSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.receiptError = '';

    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      this.receiptError = 'Only PDF, JPG and PNG files are allowed.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.receiptError = 'Receipt size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    this.receiptFile = file;
  }

  removeReceipt() {
    this.receiptFile = null;
    this.receiptError = '';
  }

  saveExpense() {
    this.expenseForm.markAllAsTouched();

    if (this.expenseForm.invalid || this.receiptError || this.savingExpense) {
      return;
    }

    const value = this.expenseForm.getRawValue();

    this.addExpense.emit({
      category: value.category,
      description: value.description.trim(),
      amount: Number(value.amount),
      receipt: this.receiptFile,
    });

    this.closeExpenseForm();
  }

  private canUseCash(): boolean {
    const user = this.auth.user() as any;

    const role = user?.role?.role_name ?? user?.role_name ?? user?.role ?? '';

    return ['admin', 'super_admin'].includes(
      String(role).toLowerCase().replace(/\s+/g, '_'),
    );
  }
}
