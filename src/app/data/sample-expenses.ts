import { Expense, ExpenseCategory } from '../models/expense.model';

interface Row {
  n: number;
  date: string;
  category: ExpenseCategory;
  vendor: string;
  description: string;
  amount: number;
  paidOn?: string;
}

const B1_OCT: Row[] = [
  {
    n: 68,
    date: '2026-10-12',
    category: 'Generator and diesel',
    vendor: 'Bharat Petroleum',
    description: 'Diesel for power backup',
    amount: 7612,
  },
  {
    n: 69,
    date: '2026-10-07',
    category: 'Salaries',
    vendor: 'Staff payroll',
    description: 'Building supervisor and electrician',
    amount: 52000,
    paidOn: '2026-10-09',
  },
  {
    n: 67,
    date: '2026-10-04',
    category: 'Lift AMC',
    vendor: 'Otis Elevator',
    description: 'Quarterly maintenance contract, monthly share',
    amount: 14500,
    paidOn: '2026-10-06',
  },
  {
    n: 66,
    date: '2026-10-02',
    category: 'Housekeeping',
    vendor: 'SparkleCare Facility Management',
    description: 'Common area cleaning and garbage collection',
    amount: 27000,
  },
  {
    n: 65,
    date: '2026-10-01',
    category: 'Security',
    vendor: 'Eagle Eye Security Services',
    description: '6 guards, round the clock',
    amount: 96000,
    paidOn: '2026-10-03',
  },
];

const TEMPLATE: {
  category: ExpenseCategory;
  vendor: string;
  description: string;
  base: number;
  day: number;
}[] = [
  {
    category: 'Security',
    vendor: 'Eagle Eye Security Services',
    description: 'Guards, round the clock',
    base: 60000,
    day: 1,
  },
  {
    category: 'Housekeeping',
    vendor: 'SparkleCare Facility Management',
    description: 'Common area cleaning and garbage collection',
    base: 22000,
    day: 2,
  },
  {
    category: 'Electricity',
    vendor: 'State electricity board',
    description: 'Common area meter bill',
    base: 18000,
    day: 9,
  },
  {
    category: 'Repairs',
    vendor: 'Local contractor',
    description: 'Plumbing and paint touch-ups',
    base: 9500,
    day: 14,
  },
];

function monthRows(
  month: string,
  start: number,
  scale: number,
  openElectricity: boolean,
): Row[] {
  return TEMPLATE.map((t, i) => {
    const date = `${month}-${String(t.day).padStart(2, '0')}`;
    const unpaid = openElectricity && t.category === 'Electricity';
    return {
      n: start + i,
      date,
      category: t.category,
      vendor: t.vendor,
      description: t.description,
      amount: Math.round((t.base * scale) / 100) * 100,
      paidOn: unpaid
        ? undefined
        : `${month}-${String(t.day + 2).padStart(2, '0')}`,
    };
  });
}

export function generateSampleExpenses(buildings: any[]): Expense[] {
  const out: Expense[] = [];
  const add = (buildingId: string, r: Row) =>
    out.push({
      id: `e-${r.n}`,
      code: `EXP-${String(r.n).padStart(4, '0')}`,
      buildingId,
      date: r.date,
      category: r.category,
      amount: r.amount,
      vendor: r.vendor,
      description: r.description,
      status: r.paidOn ? 'paid' : 'unpaid',
      paidOn: r.paidOn,
      paymentMode: r.paidOn ? 'Bank transfer' : undefined,
      createdAt: r.date,
    });

  buildings.forEach((b, i) => {
    if (b.id === 'b1') {
      B1_OCT.forEach((r) => add(b.id, r));
      monthRows('2026-09', 55, 1, false).forEach((r) => add(b.id, r));
    } else {
      const scale = 1 + (i % 3) * 0.25;
      const base = 100 + i * 10;
      monthRows('2026-10', base, scale, i % 2 === 0).forEach((r) =>
        add(b.id, r),
      );
      monthRows('2026-09', base + 5, scale, false).forEach((r) => add(b.id, r));
    }
  });
  return out;
}
