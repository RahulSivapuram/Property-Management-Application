import { Component, computed, inject, signal } from '@angular/core';
import { IconComponent } from '../../icon/icon.component';
import { BuildingProfit } from '../../models/profitability.model';
import { ProfitabilityService } from '../../services/profitability.service';
import { WorkspaceService } from '../../services/workspace.service';
import { addMonths, currentMonth, monthLabel } from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';

type Mode = 'month' | 'year';

const sum = <T>(l: T[], pick: (x: T) => number) =>
  l.reduce((s, x) => s + pick(x), 0);
const pct = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;
const COLORS = [
  'bg-pink-500',
  'bg-blue-500',
  'bg-emerald-500',
  'bg-orange-500',
  'bg-violet-500',
  'bg-teal-500',
];

function axisLabel(v: number): string {
  if (v >= 1e7) return `${(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `${(v / 1e5).toFixed(2)} L`;
  if (v >= 1e3) return `${Math.round(v / 1e3)} K`;
  return String(Math.round(v));
}

@Component({
  selector: 'app-profitability-page',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './profitability-page.component.html',
})
export class ProfitabilityPageComponent {
  private service = inject(ProfitabilityService);
  workspace = inject(WorkspaceService);

  readonly formatInr = formatInr;
  readonly axisLabel = axisLabel;
  readonly loading = this.service.loading;
  readonly modes: { value: Mode; label: string }[] = [
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ];
  readonly months = Array.from({ length: 13 }, (_, i) => {
    const value = addMonths(currentMonth(), -i);
    return { value, label: monthLabel(value) };
  });
  readonly years = [0, 1, 2].map((i) =>
    String(Number(currentMonth().slice(0, 4)) - i),
  );

  mode = signal<Mode>('month');
  month = signal(currentMonth());
  year = signal(currentMonth().slice(0, 4));
  error = signal<string | null>(null);

  periodLabel = computed(() =>
    this.mode() === 'month' ? monthLabel(this.month()) : this.year(),
  );

  constructor() {
    this.reload();
  }

  rows = computed(() => {
    const id = this.workspace.buildingFilter();
    const list = this.service
      .rows()
      .filter((r) => !id || r.buildingId === String(id));
    return list.map((r: BuildingProfit, i) => {
      const net = r.collected - r.expenses;
      return {
        ...r,
        net,
        margin: pct(net, r.collected),
        occupancy: pct(r.occupied, r.units),
        color: COLORS[i % COLORS.length],
      };
    });
  });

  totals = computed(() => {
    const r = this.rows();
    const t = {
      units: sum(r, (x) => x.units),
      occupied: sum(r, (x) => x.occupied),
      raised: sum(r, (x) => x.raised),
      collected: sum(r, (x) => x.collected),
      expenses: sum(r, (x) => x.expenses),
      net: sum(r, (x) => x.net),
      pending: sum(r, (x) => x.pending),
      vacantRent: sum(r, (x) => x.vacantRent),
    };
    return {
      ...t,
      vacant: t.units - t.occupied,
      occupancy: pct(t.occupied, t.units),
      margin: pct(t.net, t.collected),
      collectedPct: pct(t.collected, t.raised),
    };
  });

  cards = computed(() => {
    const t = this.totals();
    return [
      {
        label: 'Rent collected',
        value: formatInr(t.collected, true),
        sub: `${t.collectedPct}% of rent raised`,
        subClass: 'text-gray-400',
        icon: 'IndianRupee',
        chip: 'bg-emerald-50 text-emerald-600',
        circle: 'bg-emerald-50',
      },
      {
        label: 'Expenses',
        value: formatInr(t.expenses, true),
        sub: `${pct(t.expenses, t.collected)}% of collections`,
        subClass: 'text-gray-400',
        icon: 'FileText',
        chip: 'bg-red-50 text-red-600',
        circle: 'bg-red-50',
      },
      {
        label: 'Net income',
        value: formatInr(t.net, true),
        sub: `${t.margin}% margin`,
        subClass:
          t.net >= 0
            ? 'font-semibold text-emerald-600'
            : 'font-semibold text-red-600',
        icon: 'TrendingUp',
        chip: 'bg-indigo-50 text-indigo-600',
        circle: 'bg-indigo-50',
      },
      {
        label: 'Rent lost to vacancy, per year',
        value: formatInr(t.vacantRent * 12, true),
        sub: `${t.vacant} ${t.vacant === 1 ? 'unit' : 'units'} vacant`,
        subClass: 'text-gray-400',
        icon: 'Bell',
        chip: 'bg-orange-50 text-orange-600',
        circle: 'bg-orange-50',
      },
    ];
  });

  chart = computed(() => {
    const r = this.rows();
    const first = r.map((x) => x.name.split(' ')[0]);
    const strip = r.length > 1 && first.every((f) => f === first[0]);
    const max =
      Math.max(1, ...r.map((x) => Math.max(x.collected, x.expenses, x.net))) *
      1.05;
    const h = (v: number) => (Math.max(0, v) / max) * 100;
    return {
      ticks: [4, 3, 2, 1].map((i) => (max * i) / 4),
      bars: r.map((x) => ({
        id: x.buildingId,
        label: strip ? x.name.split(' ').slice(1).join(' ') : x.name,
        collected: x.collected,
        expenses: x.expenses,
        net: x.net,
        collectedH: h(x.collected),
        expensesH: h(x.expenses),
        netH: h(x.net),
      })),
    };
  });

  maxCollected = computed(() =>
    Math.max(1, ...this.rows().map((r) => r.collected)),
  );

  chartLabel = computed(() =>
    this.chart()
      .bars.map(
        (b) =>
          `${b.label}: collected ${formatInr(b.collected)}, expenses ${formatInr(b.expenses)}, net ${formatInr(b.net)}`,
      )
      .join('. '),
  );

  setMode(m: Mode) {
    this.mode.set(m);
    this.reload();
  }

  onMonth(e: Event) {
    this.month.set((e.target as HTMLSelectElement).value);
    this.reload();
  }

  onYear(e: Event) {
    this.year.set((e.target as HTMLSelectElement).value);
    this.reload();
  }

  segClass(active: boolean): string {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`;
  }

  private reload() {
    this.error.set(null);
    this.service
      .load(this.mode(), this.mode() === 'month' ? this.month() : this.year())
      .catch(() =>
        this.error.set('Could not load profitability. Please try again.'),
      );
  }
}
