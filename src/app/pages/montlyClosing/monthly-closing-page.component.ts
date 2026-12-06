import { Component, computed, inject, signal } from '@angular/core';
import { ClosingReport, ClosingService } from '../../services/closing.service';
import { errMsg } from '../../services/utilities.service';
import { formatInr } from '../../shared/inr.pipe';
import { monthLabel } from '../../shared/dates';
import { recentMonths } from '../../shared/months';
import { UI } from '../../shared/ui';

@Component({
  selector: 'app-monthly-closing-page',
  standalone: true,
  template: ` <div class="w-full pb-10">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2
          class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#a8203d]"
        >
          Money
        </h2>
        <h1 class="mb-1 text-3xl font-bold text-gray-900">
          Monthly closing: {{ monthText() }}
        </h1>
        <p class="max-w-xl text-xs text-gray-500">
          Verify rent and expenses, reconcile the payments, review what is still
          owed, and see each building's profit, and then close the month.
        </p>
      </div>
      <div class="mt-1 flex items-center gap-2">
        <select
          aria-label="Month"
          (change)="onMonth($event)"
          class="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20"
        >
          @for (m of months; track m.value) {
            <option [value]="m.value" [selected]="m.value === month()">
              {{ m.label }}
            </option>
          }
        </select>
        @if (r(); as d) {
          @if (d.status === 'open') {
            <button
              type="button"
              [class]="ui.btnPrimary"
              [disabled]="!d.canClose || busy()"
              (click)="close()"
            >
              Close {{ shortMonth() }}
            </button>
          } @else {
            <button
              type="button"
              [class]="ui.btn"
              [disabled]="busy()"
              (click)="reopen()"
            >
              Reopen
            </button>
          }
          <button type="button" [class]="ui.btn" (click)="print()">
            Owner report
          </button>
        }
      </div>
    </div>

    @if (notice(); as msg) {
      <p
        class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
        role="alert"
      >
        {{ msg }}
      </p>
    }

    @if (r(); as d) {
      @if (d.status === 'closed') {
        <p
          class="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700"
        >
          Closed on {{ closedOn() }}{{ d.closedBy ? ' by ' + d.closedBy : '' }}.
          Payments, expenses and meter bills for this month are locked.
        </p>
      } @else if (d.reopenReason) {
        <p
          class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700"
        >
          Reopened: {{ d.reopenReason }}
        </p>
      }

      <div class="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-sm font-bold text-gray-900">Rent collection</h3>
            <span [class]="pill(d.checks.rent.ok)">{{
              d.checks.rent.ok ? 'Verified' : 'Check'
            }}</span>
          </div>
          <p class="text-[11px] text-gray-500">
            {{ d.checks.rent.dues }} dues, {{ inr(d.checks.rent.due) }} due;
            {{ inr(d.checks.rent.collected) }} collected.
          </p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-sm font-bold text-gray-900">Expenses</h3>
            <span [class]="pill(d.checks.expenses.ok)">{{
              d.checks.expenses.ok ? 'Verified' : 'Check'
            }}</span>
          </div>
          <p class="text-[11px] text-gray-500">
            {{ d.checks.expenses.count }} expenses,
            {{ inr(d.checks.expenses.total) }}.
            @if (d.checks.expenses.unpaid) {
              {{ d.checks.expenses.unpaid }} still unpaid.
            }
          </p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-sm font-bold text-gray-900">Payments reconciled</h3>
            <span [class]="pill(d.checks.reconciled.ok)">{{
              d.checks.reconciled.ok ? 'Verified' : 'Check'
            }}</span>
          </div>
          <p class="text-[11px] text-gray-500">
            {{ d.checks.reconciled.receipts }} receipts this month,
            {{ inr(d.checks.reconciled.total) }}.
            @if (d.checks.reconciled.ok) {
              Every due matches its receipts.
            } @else {
              {{ d.checks.reconciled.mismatches }} receipt issues (overpaid dues
              or missing receipt numbers).
            }
          </p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-sm font-bold text-gray-900">Outstanding rent</h3>
            <span [class]="pill(d.checks.outstanding.ok)">{{
              d.checks.outstanding.ok ? 'Verified' : 'Check'
            }}</span>
          </div>
          <p class="mb-1 text-[11px] text-gray-500">
            {{ d.checks.outstanding.count }} dues,
            {{ inr(d.checks.outstanding.total) }} still owed up to
            {{ monthText() }}.
          </p>
          @for (i of d.checks.outstanding.items; track $index) {
            <p class="flex justify-between text-[10px] text-gray-500">
              <span
                >{{ i.tenant }} · {{ i.unit }}, {{ i.building }} ·
                {{ i.month }}</span
              >
              <span class="font-bold text-gray-900">{{ inr(i.amount) }}</span>
            </p>
          }
        </div>
      </div>

      <div
        class="mb-5 rounded-2xl bg-gradient-to-br from-[#a8203d] to-[#7d1229] p-5 text-white shadow-sm"
      >
        <p
          class="mb-3 text-[10px] font-bold uppercase tracking-wider text-white/70"
        >
          Consolidated owner report, {{ monthText() }}
        </p>
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-xl bg-white/10 p-3">
            <p class="text-xl font-bold">{{ lakh(d.owner.collected) }}</p>
            <p class="text-[10px] text-white/70">Collected</p>
          </div>
          <div class="rounded-xl bg-white/10 p-3">
            <p class="text-xl font-bold">{{ lakh(d.owner.expenses) }}</p>
            <p class="text-[10px] text-white/70">Expenses</p>
          </div>
          <div class="rounded-xl bg-white/10 p-3">
            <p class="text-xl font-bold">{{ lakh(d.owner.net) }}</p>
            <p class="text-[10px] text-white/70">
              Net income, {{ d.owner.marginPct }}%
            </p>
          </div>
          <div class="rounded-xl bg-white/10 p-3">
            <p class="text-xl font-bold">{{ d.owner.occupancyPct }}%</p>
            <p class="text-[10px] text-white/70">Occupancy</p>
          </div>
        </div>
      </div>

      <section
        class="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
      >
        <div class="flex items-center justify-between px-5 py-4">
          <h3 class="text-sm font-bold text-gray-900">Building-wise P&amp;L</h3>
          <span class="text-[10px] text-gray-400">{{ monthText() }}</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr
                class="bg-gray-50 text-[10px] font-bold uppercase tracking-wider text-gray-500"
              >
                <th class="px-4 py-3">Building</th>
                <th class="px-4 py-3 text-right">Collected</th>
                <th class="px-4 py-3 text-right">Expenses</th>
                <th class="px-4 py-3 text-right">Net income</th>
                <th class="px-4 py-3 text-right">Margin</th>
                <th class="px-4 py-3 text-right">Pending</th>
              </tr>
            </thead>
            <tbody>
              @for (b of d.buildings; track b.id) {
                <tr class="border-t border-gray-100">
                  <td class="px-4 py-3 font-bold text-gray-900">
                    {{ b.name }}
                  </td>
                  <td class="px-4 py-3 text-right tabular-nums">
                    {{ inr(b.collected) }}
                  </td>
                  <td class="px-4 py-3 text-right tabular-nums">
                    {{ inr(b.expenses) }}
                  </td>
                  <td
                    class="px-4 py-3 text-right font-bold tabular-nums"
                    [class.text-red-600]="b.net < 0"
                  >
                    {{ inr(b.net) }}
                  </td>
                  <td class="px-4 py-3 text-right tabular-nums">
                    {{ b.marginPct }}%
                  </td>
                  <td class="px-4 py-3 text-right tabular-nums">
                    {{ inr(b.pending) }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    } @else if (loading()) {
      <p class="py-14 text-center text-sm text-gray-400">Loading…</p>
    }
  </div>`,
})
export class MonthlyClosingPageComponent {
  private api = inject(ClosingService);
  readonly ui = UI;
  readonly inr = formatInr;
  readonly months = recentMonths(12);
  month = signal(this.months[0].value);
  r = signal<ClosingReport | null>(null);
  loading = signal(false);
  busy = signal(false);
  notice = signal<string | null>(null);
  monthText = computed(() => monthLabel(this.month()));
  shortMonth = computed(() => this.monthText().split(' ')[0]);
  closedOn = computed(() => {
    const t = this.r()?.closedAt;
    return t
      ? new Date(t).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.notice.set(null);
    this.api.get(this.month()).subscribe({
      next: (d) => {
        this.r.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.notice.set(errMsg(e));
        this.loading.set(false);
      },
    });
  }

  onMonth(e: Event) {
    this.month.set((e.target as HTMLSelectElement).value);
    this.r.set(null);
    this.load();
  }

  pill(ok: boolean) {
    return (
      'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ' +
      (ok ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')
    );
  }

  lakh(n: number) {
    return Math.abs(n) >= 1e5 ? `₹${(n / 1e5).toFixed(2)}L` : this.inr(n);
  }

  close() {
    if (
      !confirm(
        `Close ${this.monthText()}? Payments, expenses and meter bills for this month will be locked.`,
      )
    )
      return;
    this.act(this.api.close(this.month()));
  }

  reopen() {
    const reason = prompt(`Why are you reopening ${this.monthText()}?`)?.trim();
    if (reason) this.act(this.api.reopen(this.month(), reason));
  }

  print() {
    window.print();
  }

  private act(call: ReturnType<ClosingService['close']>) {
    this.busy.set(true);
    this.notice.set(null);
    call.subscribe({
      next: (d) => {
        this.r.set(d);
        this.busy.set(false);
      },
      error: (e) => {
        this.notice.set(errMsg(e));
        this.busy.set(false);
      },
    });
  }
}
