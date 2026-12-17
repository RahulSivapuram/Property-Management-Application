import {
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { IconComponent } from '../../icon/icon.component';
import { formatDate } from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';

@Component({
  selector: 'app-booking-receipt',
  standalone: true,
  imports: [IconComponent],
  encapsulation: ViewEncapsulation.None,
  styles: `
    @media print {
      body > *:not(app-booking-receipt) {
        display: none !important;
      }
    }
  `,
  template: `
    <div
      class="fixed inset-0 z-[60] overflow-auto bg-gray-50 print:static print:overflow-visible"
      style="print-color-adjust: exact; -webkit-print-color-adjust: exact"
    >
      <div
        class="absolute inset-x-0 top-0 h-[360px] bg-gradient-to-br from-[#7a0f23] via-[#8f1230] to-[#a8203d] print:h-[260px]"
      ></div>
      <main
        class="relative mx-auto flex min-h-full max-w-[460px] flex-col justify-center px-4 py-10"
      >
        <button
          type="button"
          class="mb-3 self-start text-xs font-semibold text-white/80 hover:text-white print:hidden"
          (click)="close.emit()"
        >
          ← Back
        </button>

        <article
          class="overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
        >
          <header
            class="bg-gradient-to-r from-[#8f1230] to-[#a8203d] px-5 py-4 text-white"
          >
            <p class="text-sm font-bold">
              {{ business()?.name ?? 'Sunrise Properties' }}
            </p>
            @if (business(); as b) {
              <p class="text-[10px] text-white/75">
                {{ b.address }} · GSTIN {{ b.gstin }}
              </p>
            }
          </header>

          <section class="px-5 py-5">
            <div class="flex items-start justify-between">
              <div>
                <p
                  class="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8203d]"
                >
                  Booking receipt
                </p>
                <h1 class="text-xl font-bold text-gray-900">
                  {{ reservation().receiptNo }}
                </h1>
              </div>
              <span
                class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-600"
              >
                <app-icon name="Check" [size]="11" /> Received
              </span>
            </div>

            <div class="my-5 border-y border-gray-100 py-5 text-center">
              <p class="text-xs text-gray-500">Booking amount received</p>
              <p class="my-1 text-4xl font-bold tracking-tight text-gray-900">
                {{ formatInr(reservation().amount) }}
              </p>
              <p class="text-xs text-gray-500">
                Reservation of unit {{ unitText() }}
              </p>
            </div>

            <dl class="grid grid-cols-2 gap-x-6 gap-y-4 text-xs">
              @for (row of details(); track row.label) {
                <div>
                  <dt class="text-[10px] font-medium text-gray-400">
                    {{ row.label }}
                  </dt>
                  <dd class="mt-0.5 font-bold text-gray-900">
                    {{ row.value }}
                  </dd>
                </div>
              }
            </dl>

            <p
              class="mt-5 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
            >
              The booking amount is non-refundable if the booking is cancelled.
            </p>

            <div class="mt-6 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-800 shadow-sm hover:bg-gray-50"
                (click)="print()"
              >
                <app-icon name="FileText" [size]="13" /> Print or save PDF
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-600"
                (click)="share()"
              >
                <app-icon name="MessageCircle" [size]="13" /> Share
              </button>
            </div>

            <p class="mt-5 text-center text-[10px] text-gray-400">
              A computer-made receipt from Sunrise Properties; no signature
              needed.
            </p>
          </section>
        </article>
      </main>
    </div>
  `,
})
export class BookingReceiptComponent {
  reservation = input.required<any>();
  unitText = input.required<string>();
  business = input<{ name: string; address: string; gstin: string } | null>(
    null,
  );
  close = output<void>();
  readonly formatInr = formatInr;

  details = computed(() => {
    const r = this.reservation();
    return [
      { label: 'Received from', value: r.name },
      { label: 'Mobile', value: r.mobile },
      { label: 'Date', value: formatDate(r.paidOn) },
      { label: 'Payment mode', value: r.mode },
      { label: 'Valid until', value: formatDate(r.validUntil) },
    ];
  });

  constructor() {
    // Move to <body> so printing shows only the receipt
    document.body.appendChild(inject(ElementRef).nativeElement);
  }

  print() {
    window.print();
  }

  share() {
    const r = this.reservation();
    const text = `Booking receipt ${r.receiptNo}: ${formatInr(r.amount)} received for unit ${this.unitText()}. Valid until ${formatDate(r.validUntil)}. Non-refundable if cancelled.`;
    window.open(
      `https://wa.me/91${r.mobile}?text=${encodeURIComponent(text)}`,
      '_blank',
    );
  }
}
