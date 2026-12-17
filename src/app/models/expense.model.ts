import { NumberValueAccessor } from '@angular/forms';

export type ExpenseStatus = 'paid' | 'unpaid';

export const EXPENSE_CATEGORIES = [
  'Maintenance',
  'Repairs',
  'Housekeeping',
  'Security',
  'Salaries',
  'Electricity',
  'Water',
  'Lift AMC',
  'Generator and diesel',
  'Property tax',
  'Insurance',
  'Legal and professional',
  'Marketing',
  'Other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_MODES = [
  'Bank transfer',
  'UPI',
  'Cash',
  'Cheque',
  'Card',
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export interface Expense {
  id: number;
  code: string;
  buildingId: number;
  date: string;
  category: ExpenseCategory;
  amount: number;
  vendor?: string;
  description?: string;
  billFileName?: string;
  status: ExpenseStatus;
  paidOn?: string;
  paymentMode?: PaymentMode;
  reference?: string;
  createdAt: string;
  billFile?: File | null;
  removeBill?: boolean;
  splitToTenants?: boolean;
}

export type ExpenseInput = Omit<Expense, 'id' | 'code' | 'createdAt'>;
