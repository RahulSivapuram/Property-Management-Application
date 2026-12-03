import { Pipe, PipeTransform } from '@angular/core';

/** 697000 -> "₹6.97 L" (compact) or "₹6,97,000" (full, Indian grouping). */
export function formatInr(value: number | null | undefined, compact = false): string {
  const v = value ?? 0;
  const sign = v < 0 ? '-' : '';
  const abs = Math.abs(v);
  if (compact && abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (compact && abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

@Pipe({ name: 'inr', standalone: true })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined, compact = false): string {
    return formatInr(value, compact);
  }
}
