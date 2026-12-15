import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { BuildingsService } from '../../services/buildings.service';
import { RentService } from '../../services/rent.service';
import { UnitsService } from '../../services/units.service';
import { WorkspaceService } from '../../services/workspace.service';
import {
  addMonths,
  currentMonth,
  monthLabel,
  todayIso,
} from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';
import { IconComponent } from '../../icon/icon.component';
import { Building } from '../../models/building';
import { ExpensesService } from '../../services/expenses.service';
import { environment } from '../../../environment';

type Mode = 'month' | 'year';

interface BuildingRow {
  building: Building;
  units: number;
  occupied: number;
  occupancy: number;
  raised: number;
  collected: number;
  spent: number;
  net: number;
  pending: number;
  overdueTenants: number;
  periodPaid: number;
}

const sum = <T>(list: T[], pick: (x: T) => number) =>
  list.reduce((s, x) => s + pick(x), 0);
const pct = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

function axisLabel(v: number): string {
  if (v >= 1e7) return `${(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `${(v / 1e5).toFixed(2)} L`;
  if (v >= 1e3) return `${Math.round(v / 1e3)} K`;
  return String(Math.round(v));
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  private rent_service = inject(RentService);
  private expenses_service = inject(ExpensesService);
  private building_service = inject(BuildingsService);
  private units_service = inject(UnitsService);
  private auth = inject(AuthService);
  workspace = inject(WorkspaceService);

  readonly formatInr = formatInr;
  readonly axisLabel = axisLabel;
  readonly business = environment.BUSINESS;
  readonly ring = 2 * Math.PI * 44;

  mode = signal<Mode>('month');
  month = signal(currentMonth());
  year = signal(currentMonth().slice(0, 4));

  readonly modes: { value: Mode; label: string }[] = [
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ];

  months = computed(() => {
    const now = currentMonth();
    return Array.from({ length: 13 }, (_, i) => {
      const value = addMonths(now, -i);
      return { value, label: monthLabel(value) };
    });
  });
  years = computed(() => {
    const y = Number(currentMonth().slice(0, 4));
    return [y, y - 1, y - 2].map(String);
  });

  periodLabel = computed(() =>
    this.mode() === 'month' ? monthLabel(this.month()) : this.year(),
  );

  greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    return `Good ${part}, ${this.auth.user()?.full_name.split(' ')[0] ?? 'there'}`;
  });

  private inPeriod = (iso: string) =>
    this.mode() === 'month'
      ? iso.slice(0, 7) === this.month()
      : iso.slice(0, 4) === this.year();

  scopedBuildings = computed(() => {
    const id: any = this.workspace.buildingFilter();
    const all = this.building_service.buildings();

    if (id == null || id === '') return all;

    return all.filter((b) => Number(b.id) === Number(id));
  });

  subtitle = computed(() => {
    const list = this.scopedBuildings();
    const where = list.length === 1 ? list[0].name : `${list.length} buildings`;
    return `${this.business.name} · ${where} · ${this.periodLabel()}`;
  });

  rows = computed<BuildingRow[]>(() => {
    const today = todayIso();
    const buildings = this.scopedBuildings();
    const views = this.rent_service.views();
    const payments = this.rent_service.payments();
    const expenses = this.expenses_service.expenses();
    const units = this.units_service.units();

    return buildings.map((building) => {
      const id = building.id;

      const dues = views.filter((v) => v.due.buildingId === id);

      // Dues belonging to the selected month/year
      const periodDues = dues.filter((v) => this.inPeriod(`${v.due.month}-01`));

      // Actual cash received during the selected period
      const buildingPayments = payments.filter((p: any) => p.buildingId === id);

      const collected = sum(
        buildingPayments.filter((p: any) => this.inPeriod(p.paidOn)),
        (p) => p.amount,
      );

      // Amount paid against dues raised in the selected period
      const periodPaid = sum(periodDues, (v) => v.paid);

      const spent = sum(
        expenses.filter((e) => e.buildingId === id && this.inPeriod(e.date)),
        (e) => e.amount,
      );

      const mine = units.filter((u) => u.buildingId === id);

      const occupied = mine.filter((u) => u.status === 'occupied').length;

      // Distinct tenants with overdue balances
      const late = new Set(
        dues
          .filter((v) => v.balance > 0 && v.due.dueDate < today)
          .map((v) => v.due.tenantId),
      );

      return {
        building,
        units: mine.length,
        occupied,
        occupancy: pct(occupied, mine.length),
        raised: sum(periodDues, (v) => v.due.amount),
        periodPaid,
        collected,
        spent,
        net: collected - spent,
        pending: sum(dues, (v) => v.balance),
        overdueTenants: late.size,
      };
    });
  });

  // rows = computed<BuildingRow[]>(() => {
  //   const today = todayIso();
  //   const views = this.rent_service.views();
  //   const payments = this.rent_service.payments();
  //   const expenses = this.expenses_service.expenses();
  //   const units = this.units_service.units();

  //   return this.scopedBuildings().map((building) => {
  //     const id = building.id;
  //     const dues = views.filter((v) => v.due.buildingId === id);
  //     const periodDues = dues.filter((v) => this.inPeriod(`${v.due.month}-01`));
  //     const collected = sum(
  //       payments.filter(
  //         (p: any) => p.buildingId === id && this.inPeriod(p.paidOn),
  //       ),
  //       (p) => p.amount,
  //     );
  //     const spent = sum(
  //       expenses.filter((e) => e.buildingId === id && this.inPeriod(e.date)),
  //       (e) => e.amount,
  //     );
  //     const mine = units.filter((u) => u.buildingId === id);
  //     const occupied = mine.filter((u) => u.status === 'occupied').length;
  //     const late = new Set(
  //       dues
  //         .filter((v) => v.balance > 0 && v.due.dueDate < today)
  //         .map((v) => v.due.tenantId),
  //     );

  //     return {
  //       building,
  //       units: mine.length,
  //       occupied,
  //       occupancy: pct(occupied, mine.length),
  //       raised: sum(periodDues, (v) => v.due.amount),
  //       periodPaid: sum(periodDues, (v) => v.paid),
  //       collected,
  //       spent,
  //       net: collected - spent,
  //       pending: sum(dues, (v) => v.balance),
  //       overdueTenants: late.size,
  //     };
  //   });
  // });

  // totals = computed(() => {
  //   const r = this.rows();
  //   const t = {
  //     units: sum(r, (x) => x.units),
  //     occupied: sum(r, (x) => x.occupied),
  //     raised: sum(r, (x) => x.raised),
  //     periodPaid: sum(r, (x) => x.periodPaid),
  //     collected: sum(r, (x) => x.collected),
  //     spent: sum(r, (x) => x.spent),
  //     net: sum(r, (x) => x.net),
  //     pending: sum(r, (x) => x.pending),
  //     overdueTenants: sum(r, (x) => x.overdueTenants),
  //   };
  //   return {
  //     ...t,
  //     occupancy: pct(t.occupied, t.units),
  //     periodCollectedPct: pct(t.periodPaid, t.raised),
  //     margin: pct(t.net, t.collected),
  //   };
  // });

  totals = computed(() => {
    const r = this.rows();

    const t = {
      units: sum(r, (x) => x.units),
      occupied: sum(r, (x) => x.occupied),
      raised: sum(r, (x) => x.raised),
      periodPaid: sum(r, (x) => x.periodPaid),
      collected: sum(r, (x) => x.collected),
      spent: sum(r, (x) => x.spent),
      net: sum(r, (x) => x.net),
      pending: sum(r, (x) => x.pending),
      overdueTenants: sum(r, (x) => x.overdueTenants),
    };

    return {
      ...t,
      occupancy: pct(t.occupied, t.units),
      periodCollectedPct: pct(t.periodPaid, t.raised),
      margin: pct(t.net, t.collected),
    };
  });

  categories = computed(() => {
    const ids = new Set(this.scopedBuildings().map((b) => b.id));
    const totals = new Map<string, number>();
    for (const e of this.expenses_service.expenses()) {
      if (ids.has(e.buildingId) && this.inPeriod(e.date))
        totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
    }
    const list = [...totals]
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
    const top = list[0]?.amount ?? 0;
    return list.slice(0, 6).map((c) => ({
      ...c,
      width: top ? Math.max(4, (c.amount / top) * 100) : 0,
    }));
  });

  tiles = computed(() => {
    const t = this.totals();
    return [
      { v: String(t.units), l: `Units, ${t.occupied} occupied` },
      { v: formatInr(t.raised, true), l: 'Rent raised' },
      { v: `${t.periodCollectedPct}%`, l: "Collected of this period's rent" },
      { v: formatInr(t.pending, true), l: 'Pending, all months' },
    ];
  });

  cards = computed(() => {
    const t = this.totals();
    const topCategory = this.categories()[0]?.name;
    return [
      {
        label: 'Total rent collected',
        value: formatInr(t.collected, true),
        sub: `${formatInr(t.periodPaid, true)} paid against selected period dues`,
        subClass: 'text-gray-400',
        icon: 'IndianRupee',
        chip: 'bg-emerald-50 text-emerald-600',
        circle: 'bg-emerald-50',
      },
      {
        label: 'Total expenses',
        value: formatInr(t.spent, true),
        sub: topCategory ? `Most: ${topCategory}` : 'No expenses yet',
        subClass: 'text-gray-400',
        icon: 'FileText',
        chip: 'bg-red-50 text-red-600',
        circle: 'bg-red-50',
      },
      {
        label: 'Pending rent',
        value: formatInr(t.pending, true),
        sub: t.overdueTenants
          ? `${t.overdueTenants} ${t.overdueTenants === 1 ? 'tenant' : 'tenants'} overdue`
          : 'Nobody overdue',
        subClass: t.overdueTenants
          ? 'font-semibold text-red-600'
          : 'text-gray-400',
        icon: 'Bell',
        chip: 'bg-orange-50 text-orange-600',
        circle: 'bg-orange-50',
      },
      {
        label: 'Net income',
        value: formatInr(t.net, true),
        sub: `${t.margin}% of collections`,
        subClass:
          t.net >= 0
            ? 'font-semibold text-emerald-600'
            : 'font-semibold text-red-600',
        icon: 'TrendingUp',
        chip: 'bg-indigo-50 text-indigo-600',
        circle: 'bg-indigo-50',
      },
    ];
  });

  chart = computed(() => {
    const now = currentMonth();
    const end =
      this.mode() === 'month'
        ? this.month()
        : `${this.year()}-12` > now
          ? now
          : `${this.year()}-12`;
    const ids = new Set(this.scopedBuildings().map((b) => b.id));
    const payments = this.rent_service.payments();
    const expenses = this.expenses_service.expenses();

    const bars = Array.from({ length: 6 }, (_, i) => {
      const m = addMonths(end, i - 5);
      return {
        month: m,
        label: monthLabel(m).slice(0, 3),
        collected: sum(
          payments.filter(
            (p: any) => ids.has(p.buildingId) && p.paidOn.slice(0, 7) === m,
          ),
          (p) => p.amount,
        ),
        spent: sum(
          expenses.filter(
            (e) => ids.has(e.buildingId) && e.date.slice(0, 7) === m,
          ),
          (e) => e.amount,
        ),
      };
    });
    const max =
      Math.max(1, ...bars.map((b) => Math.max(b.collected, b.spent))) * 1.05;
    return {
      max,
      ticks: [4, 3, 2, 1].map((i) => (max * i) / 4),
      bars: bars.map((b) => ({
        ...b,
        collectedH: (b.collected / max) * 100,
        spentH: (b.spent / max) * 100,
      })),
    };
  });

  chartLabel = computed(() =>
    this.chart()
      .bars.map(
        (b) =>
          `${monthLabel(b.month)}: collected ${formatInr(b.collected)}, spent ${formatInr(b.spent)}`,
      )
      .join('. '),
  );

  ngOnInit() {
    if (!this.building_service.buildings().length) {
      this.building_service.getBuildings();
    }

    this.units_service.load();
    this.expenses_service.load();
    this.rent_service.load();
  }

  segClass(active: boolean): string {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
      active
        ? 'bg-white text-gray-900 shadow-sm'
        : 'text-gray-500 hover:text-gray-800'
    }`;
  }

  occupancyBar(p: number): string {
    return p >= 90 ? 'bg-emerald-500' : p >= 75 ? 'bg-amber-400' : 'bg-red-400';
  }
}
