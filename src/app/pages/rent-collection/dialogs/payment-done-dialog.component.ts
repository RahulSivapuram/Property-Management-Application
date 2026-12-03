import { Component, computed, input, output } from '@angular/core';
import { ReceiptView } from '../../../models/rent.model';
import { monthLabel } from '../../../shared/dates';
import { formatInr } from '../../../shared/inr.pipe';
import { ModalComponent } from '../../../shared/modal.component';
import { IconComponent } from '../../../icon/icon.component';
import { UI } from '../../../shared/ui';

@Component({
  selector: 'app-payment-done-dialog',
  standalone: true,
  imports: [ModalComponent, IconComponent],
  template: `
    <app-modal
      heading="Payment recorded"
      [subtitle]="'Receipt ' + receipt().payment.receiptNo"
      size="sm"
      (closed)="closed.emit()"
    >
      <div class="flex flex-col items-center gap-1 py-2 text-center">
        <span
          class="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-500"
        >
          <app-icon name="Check" [size]="20" />
        </span>
        <p class="text-2xl font-bold text-gray-900">
          {{ formatInr(receipt().payment.amount) }}
        </p>
        <p class="text-[11px] text-gray-500">
          {{ receipt().tenantName }} · {{ receipt().unitNumber }},
          {{ receipt().buildingName }}
        </p>
        <p class="text-[11px] text-gray-500">
          {{ receipt().kind }} for {{ month() }} · {{ receipt().payment.mode }}
        </p>
        @if (receipt().balanceAfter === 0) {
          <span
            class="mt-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600"
            >Paid in full</span
          >
        } @else {
          <span
            class="mt-2 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-600"
          >
            Part paid · {{ formatInr(receipt().balanceAfter) }} left
          </span>
        }
      </div>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="open.emit()">
          <app-icon name="FileText" [size]="13" /> Open receipt
        </button>
        <button type="button" [class]="ui.wa" (click)="whatsapp.emit()">
          <app-icon name="MessageCircle" [size]="14" /> Send receipt on WhatsApp
        </button>
      </div>
    </app-modal>
  `,
})
export class PaymentDoneDialogComponent {
  readonly ui = UI;
  readonly formatInr = formatInr;

  receipt = input.required<ReceiptView>();
  open = output<void>();
  whatsapp = output<void>();
  closed = output<void>();

  month = computed(() => monthLabel(this.receipt().month));
}
