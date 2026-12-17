export const DUE_KINDS = ['Rent', 'Electricity', 'Water', 'Other'] as const;
export type DueKind = (typeof DUE_KINDS)[number];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank transfer'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export interface Due {
  id: number;
  tenantId: number;
  buildingId: number;
  unitId: number;
  month: string;
  kind: DueKind;
  dueDate: string;
  amount: number;
  rentAmount: number;
  maintenanceAmount: number;
  parkingAmount: number;
  utilityAmount: number;
  depositPending: number;
  raisedAt: string;
  lastReminderAt?: string;
}

export interface Payment {
  id: number;
  receiptNo: string;
  dueId: number;
  tenantId: number;
  buildingId: number;
  unitId: string;
  amount: number;
  paidOn: string;
  mode: PaymentMode;
  reference?: string;
  note?: string;
  createdAt: string;
  receiptSentAt?: string;
  receiptFileName?: string;
  hasReceipt?: boolean;
}

export type PaymentInput = Pick<
  Payment,
  'amount' | 'paidOn' | 'mode' | 'reference' | 'note'
>;

export type DueStatus = 'paid' | 'partial' | 'overdue' | 'due';

export const DUE_STATUS: Record<DueStatus, { label: string; cls: string }> = {
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-600' },
  partial: { label: 'Partial', cls: 'bg-amber-50 text-amber-600' },
  overdue: { label: 'Overdue', cls: 'bg-red-50 text-red-600' },
  due: { label: 'Due', cls: 'bg-blue-50 text-blue-600' },
};

export interface DueView {
  due: Due;
  tenantName: string;
  mobile: string;
  unitNumber: string;
  buildingName: string;
  paid: number;
  balance: number;
  status: DueStatus;
}

export interface ReceiptView {
  payment: Payment;
  tenantName: string;
  mobile: string;
  unitNumber: string;
  buildingName: string;
  month: string;
  kind: DueKind;
  dueAmount: number;
  balanceAfter: number;
}

export interface PaymentView {
  id: number;
  due_id: number;
  building_id: number;
  receipt_no: string;
  amount: number;
  paid_on: string;
  mode: string;
  reference: string | null;
  receipt_sent_at: string | null;
  created_at: string;
  updated_at: string;
}
