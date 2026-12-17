import { Component, computed, inject, signal } from '@angular/core';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseInput,
} from '../../models/expense.model';
import { BuildingsService } from '../../services/buildings.service';
import { ExpensesService } from '../../services/expenses.service';
import { WorkspaceService } from '../../services/workspace.service';
import { formatInr } from '../../shared/inr.pipe';

import {
  AddExpenseDialogComponent,
  BuildingOption,
} from './dialogs/add-expense-dialog.component';
import { UI } from '../../shared/ui';
import { currentMonth, formatDate, monthLabel } from '../../shared/dates';
import { monthKey, recentMonths } from '../../shared/months';
import { compactInr } from '../../shared/money';
import { IconComponent } from '../../icon/icon.component';
import { NotificationService } from '../../services/notification.service';
import { RentService } from '../../services/rent.service';
import { firstValueFrom } from 'rxjs';

type CategoryFilter = 'all' | ExpenseCategory;

@Component({
  selector: 'app-expenses-page',
  standalone: true,
  imports: [AddExpenseDialogComponent, IconComponent],
  templateUrl: './expenses-page.component.html',
})
export class ExpensesPageComponent {
  building_service = inject(BuildingsService);
  expenses_service = inject(ExpensesService);
  workspace = inject(WorkspaceService);
  notify = inject(NotificationService);
  rent_service = inject(RentService);
  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly compactInr = compactInr;
  readonly months = recentMonths(12);

  savingExpense = signal(false);
  month = signal(currentMonth());
  category = signal<CategoryFilter>('all');
  dialog = signal<{ expense: Expense | null } | null>(null);
  dialogError = signal<string | null>(null);
  notice = signal<string | null>(null);
  markingPaidId = signal<number | null>(null);
  monthText = computed(() => monthLabel(this.month()));

  buildingOptions = computed<BuildingOption[]>(() =>
    this.building_service.buildings().map((b) => ({ id: b.id, name: b.name })),
  );

  defaultBuildingId = computed(
    () => this.workspace.buildingFilter() ?? this.buildingOptions()[0]?.id ?? 0,
  );

  scoped = computed(() => {
    const building = this.workspace.buildingFilter();
    const month = this.month();
    return this.expenses_service
      .expenses()
      .filter(
        (e) =>
          monthKey(e.date) === month &&
          (!building || e.buildingId === building),
      );
  });

  total = computed(() => this.scoped().reduce((s, e) => s + e.amount, 0));
  unpaid = computed(() => this.scoped().filter((e) => e.status === 'unpaid'));
  unpaidTotal = computed(() => this.unpaid().reduce((s, e) => s + e.amount, 0));

  chips = computed(() => {
    const sums = new Map<ExpenseCategory, number>();
    for (const e of this.scoped())
      sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount);
    return [...sums.entries()]
      .map(([name, amount]) => ({ name, amount }))
      .sort(
        (a, b) =>
          b.amount - a.amount ||
          EXPENSE_CATEGORIES.indexOf(a.name) -
            EXPENSE_CATEGORIES.indexOf(b.name),
      );
  });

  activeCategory = computed<CategoryFilter>(() => {
    const c = this.category();
    return c === 'all' || this.chips().some((x) => x.name === c) ? c : 'all';
  });

  rows = computed(() => {
    const names = new Map(
      this.building_service.buildings().map((b) => [b.id, b.name]),
    );
    const c = this.activeCategory();
    return this.scoped()
      .filter((e) => c === 'all' || e.category === c)
      .map((e) => ({ expense: e, building: names.get(e.buildingId) ?? '-' }))
      .sort(
        (a, b) =>
          b.expense.date.localeCompare(a.expense.date) ||
          b.expense.code.localeCompare(a.expense.code),
      );
  });

  rowsTotal = computed(() =>
    this.rows().reduce((s, r) => s + r.expense.amount, 0),
  );

  ngOnInit() {
    if (!this.building_service.buildings().length)
      this.building_service.getBuildings();
    this.expenses_service.load();
  }

  onMonth(e: Event) {
    this.month.set((e.target as HTMLSelectElement).value);
    this.category.set('all');
  }

  chipClass(value: CategoryFilter): string {
    return `rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
      this.activeCategory() === value
        ? 'border-[#a8203d] bg-red-50 text-[#a8203d]'
        : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-300'
    }`;
  }

  openAdd() {
    this.dialogError.set(null);
    this.dialog.set({ expense: null });
  }

  openEdit(e: Expense) {
    this.dialogError.set(null);
    this.dialog.set({ expense: e });
  }

  async onSave(input: ExpenseInput) {
    if (this.savingExpense()) return;

    const editing = this.dialog()?.expense;
    this.savingExpense.set(true);

    try {
      if (editing) {
        await this.expenses_service.updateExpense(editing.id, input);
      } else {
        await this.expenses_service.addExpense(input);
      }

      await this.rent_service.load();
      this.dialog.set(null);
      this.notify.success(
        editing ? 'Expense updated successfully' : 'Expense added successfully',
      );

      const m = monthKey(input.date);
      if (this.months.some((x) => x.value === m)) {
        this.month.set(m);
      }
    } catch (e: any) {
      console.error('onSave:', e);

      const detail = e?.error?.detail;

      this.dialogError.set(
        Array.isArray(detail)
          ? detail.map((x: any) => x.msg).join(', ')
          : (detail ?? 'Could not save the expense.'),
      );
    } finally {
      this.savingExpense.set(false);
    }
  }

  async viewBill(e: Expense) {
    const tab = window.open('', '_blank');

    if (!tab) {
      this.notify.error('Please allow pop-ups to view the bill.');
      return;
    }

    try {
      const blob: any = await firstValueFrom(
        this.expenses_service.getBill(e.id),
      );

      const url = URL.createObjectURL(blob);

      tab.location.href = url;

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      tab.close();
      console.error('View bill:', err);
      this.notify.error('Could not open the uploaded bill.');
    }
  }

  async markPaid(e: Expense) {
    if (this.markingPaidId() !== null) return;

    this.notice.set(null);
    this.markingPaidId.set(e.id);

    try {
      await this.expenses_service.markPaid(e.id);
    } catch (err: any) {
      this.notice.set(err.error?.detail ?? 'Something went wrong.');
    } finally {
      this.markingPaidId.set(null);
    }
  }
}
