import { Due, Payment, PaymentMode } from '../models/rent.model';
import { Tenant } from '../models/tenant.model';
import { addDays, addMonths, currentMonth, dueDateFor } from '../shared/dates';

const MODES: PaymentMode[] = ['UPI', 'Bank transfer', 'Cash', 'Cheque'];
const pad4 = (n: number) => String(n).padStart(4, '0');

/**
 * Sample rent history for the current month and the two before it, so the page is
 * never empty. Within each building, tenant number k decides what happened:
 *   this month  k % 3 = 2 unpaid, k % 7 = 3 half paid, everyone else paid in full
 *   last month  k % 13 = 6 still unpaid
 *   2 months ago k % 17 = 9 still unpaid
 */
export function generateSampleRent(
  tenants: Tenant[],
  today: string,
): { dues: Due[]; payments: Payment[] } {
  const now = currentMonth();
  const months = [addMonths(now, -2), addMonths(now, -1), now];
  const seen = new Map<string, number>();
  const dues: Due[] = [];
  const draft: Omit<Payment, 'receiptNo'>[] = [];

  for (const t of tenants) {
    const k = seen.get(t.buildingId) ?? 0;
    seen.set(t.buildingId, k + 1);
    const amount = t.monthlyRent + t.maintenance;

    for (const month of months) {
      const dueDate = dueDateFor(month, t.rentDueDay);
      const due: Due = {
        id: `d-${t.id}-${month}`,
        tenantId: t.id,
        buildingId: t.buildingId,
        unitId: t.unitId,
        month,
        kind: 'Rent',
        dueDate,
        amount,
        raisedAt: `${month}-01`,
      };
      dues.push(due);

      let paying = amount;
      if (month === now) {
        if (k % 3 === 2) paying = 0;
        else if (k % 7 === 3) paying = Math.floor(amount / 2);
      } else if (month === months[1] && k % 13 === 6) paying = 0;
      else if (month === months[0] && k % 17 === 9) paying = 0;
      if (paying <= 0) continue;

      const wanted =
        paying === amount
          ? addDays(dueDate, -(k % 3))
          : addDays(dueDate, k % 4);
      draft.push({
        id: `p-${due.id}`,
        dueId: due.id,
        tenantId: t.id,
        buildingId: t.buildingId,
        unitId: t.unitId,
        amount: paying,
        paidOn: wanted > today ? today : wanted,
        mode: MODES[k % MODES.length],
        createdAt: wanted,
      });
    }
  }

  // Receipt numbers run in date order, one counter per year.
  const counters = new Map<string, number>();
  const payments: Payment[] = draft
    .sort(
      (a, b) => a.paidOn.localeCompare(b.paidOn) || a.id.localeCompare(b.id),
    )
    .map((p) => {
      const year = p.paidOn.slice(0, 4);
      const n = (counters.get(year) ?? 0) + 1;
      counters.set(year, n);
      return { ...p, receiptNo: `RCT-${year}-${pad4(n)}` };
    });

  return { dues, payments };
}
