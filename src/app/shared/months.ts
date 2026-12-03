import { addMonths, todayIso } from './dates';

export interface MonthOption {
  /** yyyy-mm */
  value: string;
  /** October 2026 */
  label: string;
}

/** 2026-10-12 -> "2026-10" */
export const monthKey = (iso: string): string => iso.slice(0, 7);

/** "2026-10" -> "October 2026" */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

/** This month and the previous ones, newest first. */
export function recentMonths(count: number): MonthOption[] {
  const first = todayIso().slice(0, 7) + '-01';
  return Array.from({ length: count }, (_, i) => {
    const value = monthKey(addMonths(first, -i));
    return { value, label: monthLabel(value) };
  });
}
