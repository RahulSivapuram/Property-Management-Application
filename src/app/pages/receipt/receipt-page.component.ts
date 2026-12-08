import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';

import { RentService } from '../../services/rent.service';
import { formatDate, monthLabel } from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';
import { receiptLink, receiptMessage } from '../../shared/messages';

import { IconComponent } from '../../icon/icon.component';
import { environment } from '../../../environment';
import { OwnerService } from '../../services/owner.service';

@Component({
  selector: 'app-receipt-page',
  standalone: true,
  imports: [IconComponent],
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
        @if (canGoBack) {
          <button
            type="button"
            class="mb-3 self-start text-xs font-semibold text-white/80 hover:text-white print:hidden"
            (click)="back()"
          >
            ← Back
          </button>
        }

        @if (receipt(); as r) {
          <article
            class="overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
          >
            <header
              class="flex items-center gap-3 bg-gradient-to-r from-[#8f1230] to-[#a8203d] px-5 py-4 text-white"
            >
              <span
                class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 10.5 12 3l9 7.5" />
                  <path d="M5 9.5V20h14V9.5" />
                  <path d="M10 20v-6h4v6" />
                </svg>
              </span>
              <div class="min-w-0">
                @if (business(); as b) {
                  <p class="truncate text-sm font-bold">{{ b.name }}</p>
                  <p class="text-[10px] leading-snug text-white/75">
                    {{ b.address }} · GSTIN {{ b.gstin }}
                  </p>
                }
              </div>
            </header>

            <section class="px-5 py-5">
              <div class="flex items-start justify-between">
                <div>
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8203d]"
                  >
                    Payment receipt
                  </p>
                  <h1 class="text-xl font-bold text-gray-900">
                    {{ r.payment.receiptNo }}
                  </h1>
                </div>
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-600"
                >
                  <app-icon name="Check" [size]="11" /> Received
                </span>
              </div>

              <div class="my-5 border-y border-gray-100 py-5 text-center">
                <p class="text-xs text-gray-500">Amount received</p>
                <p class="my-1 text-4xl font-bold tracking-tight text-gray-900">
                  {{ formatInr(r.payment.amount) }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ r.kind }} for {{ monthLabel(r.month) }}
                </p>
              </div>

              <dl class="grid grid-cols-2 gap-x-6 gap-y-4 text-xs">
                @for (row of details(); track row.label) {
                  <div>
                    <dt class="text-[10px] font-medium text-gray-400">
                      {{ row.label }}
                    </dt>
                    <dd
                      [class]="
                        'mt-0.5 font-bold ' + (row.cls ?? 'text-gray-900')
                      "
                    >
                      {{ row.value }}
                    </dd>
                  </div>
                }
              </dl>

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
        } @else {
          <article
            class="rounded-2xl bg-white px-6 py-12 text-center shadow-2xl ring-1 ring-black/5"
          >
            <h1 class="text-base font-bold text-gray-900">Receipt not found</h1>
            <p class="mt-1 text-xs text-gray-500">
              This link may be wrong or the receipt may have been removed.
            </p>
          </article>
        }
      </main>
    </div>
  `,
})
export class ReceiptPageComponent {
  private rent_service = inject(RentService);
  private router = inject(Router);
  private owner_service = inject(OwnerService);

  readonly business = computed(() => this.owner_service.owners()[0] ?? null);
  readonly formatInr = formatInr;
  readonly monthLabel = monthLabel;

  private id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => Number(p.get('id')))),
    { initialValue: 0 },
  );
  receipt = computed(() => this.rent_service.receiptById(this.id()));

  canGoBack = (history.state?.navigationId ?? 1) > 1;

  details = computed(() => {
    const r = this.receipt();
    if (!r) return [];
    return [
      { label: 'Received from', value: r.tenantName },
      { label: 'Unit', value: `${r.unitNumber}, ${r.buildingName}` },
      { label: 'Paid on', value: formatDate(r.payment.paidOn) },
      { label: 'Method', value: r.payment.mode },
      { label: 'Billed for the month', value: formatInr(r.dueAmount) },
      r.balanceAfter === 0
        ? { label: 'Balance', value: 'Paid in full' }
        : {
            label: 'Balance',
            value: formatInr(r.balanceAfter),
            cls: 'text-red-600',
          },
    ];
  });

  async ngOnInit() {
    await Promise.all([
      this.owner_service.getOwners(),
      this.rent_service.load(),
      this.rent_service.loadReceipt(this.id()),
    ]);
    console.log('Business:', this.business());
    console.log('Receipt:', this.receipt());
  }

  back() {
    history.back();
  }

  print() {
    window.print();
  }

  async share() {
    const r = this.receipt();
    if (!r) return;
    const text = receiptMessage(r);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Receipt ${r.payment.receiptNo}`,
          text,
          url: receiptLink(r.payment.id),
        });
        return;
      } catch {
        return;
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener',
    );
  }
}
