const pad = (n: number) => String(n).padStart(2, '0');
const SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parse(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

function toIso(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function todayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const { y, m, d } = parse(iso);
  return toIso(new Date(Date.UTC(y, m - 1, d + days)));
}

/** The usual Indian rent agreement: 11 months, ending the day before the anniversary. */
export function defaultLeaseEnd(startIso: string, months = 11): string {
  return addDays(addMonths(startIso, months), -1);
}

/** 2025-09-01 -> "1 Sept 2025" */
export function formatDate(iso: string): string {
  if (!iso) return '-';
  const { y, m, d } = parse(iso);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function dueDateFor(month: string, day: number): string {
  const last = Number(lastDay(month).slice(8));
  return `${month}-${pad(Math.min(Math.max(day, 1), last))}`;
}

export function lastDay(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return toIso(new Date(y, m, 0));
}
export const firstDay = (month: string): string => `${month}-01`;

export const currentMonth = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const addMonths = (ym: string, n: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const monthLabel = (ym: string): string => {
  if (!ym) return '';
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
};
