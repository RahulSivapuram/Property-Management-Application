import { BuildingsService } from '../../services/buildings.service';
import { WorkspaceService } from '../../services/workspace.service';
import { UI } from '../../shared/ui';
import { IconComponent } from '../../icon/icon.component';
import { formatInr } from '../../shared/inr.pipe';
import { formatDate } from '../../shared/dates';
import {
  ReportData,
  ReportKind,
  ReportsService,
} from '../../services/reports.service';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

type Preset = 'month' | 'last' | 'three' | 'year';
const range = (p: Preset): [string, string] => {
  const n = new Date(),
    y = n.getFullYear(),
    m = n.getMonth();
  switch (p) {
    case 'month':
      return [iso(new Date(y, m, 1)), iso(n)];
    case 'last':
      return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
    case 'three':
      return [iso(new Date(y, m - 2, 1)), iso(n)];
    default:
      return [iso(new Date(y, 0, 1)), iso(n)];
  }
};

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css',
})
export class ReportsComponent {
  private reports = inject(ReportsService);
  private buildings = inject(BuildingsService);
  private workspace = inject(WorkspaceService);
  readonly ui = UI;

  readonly kinds: { value: ReportKind; label: string; icon: string }[] = [
    { value: 'pnl', label: 'Profit and loss', icon: 'TrendingUp' },
    { value: 'rent', label: 'Rent collection', icon: 'IndianRupee' },
    { value: 'dues', label: 'Dues and pending', icon: 'Bell' },
    { value: 'expenses', label: 'Expenses', icon: 'FileText' },
  ];
  readonly presets: { value: Preset; label: string }[] = [
    { value: 'month', label: 'This month' },
    { value: 'last', label: 'Last month' },
    { value: 'three', label: 'Last 3 months' },
    { value: 'year', label: 'This year' },
  ];

  kind = signal<ReportKind>('pnl');
  preset = signal<Preset | null>('month');
  from = signal(range('month')[0]);
  to = signal(range('month')[1]);
  data = signal<ReportData | null>(null);
  error = signal<string | null>(null);
  loading = signal(false);

  scope = computed(() => {
    const id = this.workspace.buildingFilter();
    return id
      ? (this.buildings.buildings().find((b) => b.id === id)?.name ?? '')
      : 'All buildings';
  });

  constructor() {
    if (!this.buildings.buildings().length) this.buildings.getBuildings();
    effect(() => {
      const kind = this.kind();
      const from = this.from();
      const to = this.to();
      const b = this.workspace.buildingFilter();
      untracked(() => this.load(kind, from, to, b));
    });
  }

  private async load(
    kind: ReportKind,
    from: string,
    to: string,
    b: number | null,
  ) {
    if (!from || !to) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      this.data.set(await this.reports.get(kind, from, to, b));
    } catch (e: any) {
      this.data.set(null);
      this.error.set(e.error?.detail ?? 'Could not load the report.');
    } finally {
      this.loading.set(false);
    }
  }

  pick(p: Preset) {
    const [f, t] = range(p);
    this.preset.set(p);
    this.from.set(f);
    this.to.set(t);
  }

  setDate(which: 'from' | 'to', e: Event) {
    this.preset.set(null);
    (which === 'from' ? this.from : this.to).set(
      (e.target as HTMLInputElement).value,
    );
  }

  cell(type: string, v: any): string {
    if (v == null || v === '') return '-';
    if (type === 'inr') return formatInr(v);
    if (type === 'pct') return `${v}%`;
    if (type === 'date') return formatDate(v);
    return String(v);
  }

  cardClass(k: ReportKind) {
    return `relative overflow-hidden rounded-2xl border bg-white p-4 text-left shadow-sm transition-colors ${
      this.kind() === k
        ? 'border-2 border-[#a8203d]'
        : 'border-gray-100 hover:border-gray-300'
    }`;
  }

  presetClass(p: Preset) {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold ${
      this.preset() === p
        ? 'bg-[#7a0f23] text-white'
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
    }`;
  }

  /** Opens in Excel. */
  exportExcel() {
    const d = this.data();
    if (!d) return;
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const line = (r: Record<string, any>) =>
      d.columns.map((c: any) => esc(r[c.key])).join(',');
    const csv = [
      esc(`${d.title}, ${this.scope()}, ${this.from()} to ${this.to()}`),
      d.columns.map((c: any) => esc(c.label)).join(','),
      ...d.rows.map(line),
      line(d.totals),
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }),
    );
    a.download = `${this.kind()}-${this.from()}-to-${this.to()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  print() {
    window.print();
  }
}
