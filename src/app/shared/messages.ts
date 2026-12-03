import { DueView, ReceiptView } from '../models/rent.model';
import { formatDate, monthLabel } from './dates';
import { formatInr } from './inr.pipe';

export function receiptLink(paymentId: number): string {
  return `${window.location.origin}/r/${paymentId}`;
}

export function reminderMessage(v: DueView): string {
  return (
    `Hello ${v.tenantName}, a gentle reminder: ${formatInr(v.balance)} is pending towards ` +
    `${v.due.kind.toLowerCase()} for ${monthLabel(v.due.month)} (unit ${v.unitNumber}, ${v.buildingName}). ` +
    `Due date: ${formatDate(v.due.dueDate)}. Please pay at the earliest. Thank you.`
  );
}

export function receiptMessage(r: ReceiptView): string {
  const p = r.payment;
  return (
    `Hello ${r.tenantName}, we have received ${formatInr(p.amount)} on ${formatDate(p.paidOn)} (${p.mode}) ` +
    `towards ${r.kind.toLowerCase()} for ${monthLabel(r.month)}, unit ${r.unitNumber}, ${r.buildingName}. ` +
    `Receipt no. ${p.receiptNo}. Thank you.`
  );
}
