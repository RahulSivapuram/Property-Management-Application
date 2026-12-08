import { Component, input, output } from '@angular/core';
import { formatDate } from '../../shared/dates';
import { formatInr } from '../../shared/inr.pipe';
import { UI } from '../../shared/ui';

export interface PendingDue {
  id: number;
  /** e.g. "October 2026" */
  month: string;
  kind: string;
  dueDate: string;
  balance: number;
}

@Component({
  selector: 'app-end-lease-dialog',
  standalone: true,
  host: { '(document:keydown.escape)': 'cancel.emit()' },
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-lease-title"
    >
      <div
        class="flex max-h-[92vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div class="flex items-start justify-between px-5 pt-5">
          <div>
            <h2 id="end-lease-title" class="text-sm font-bold text-gray-900">
              End lease: {{ name() }}
            </h2>
            <p class="mt-0.5 text-[11px] text-gray-500">{{ unit() }}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            class="-mr-1 rounded-md px-2 text-lg leading-none text-gray-400 hover:text-gray-700"
            (click)="cancel.emit()"
          >
            ×
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-5 py-5">
          @if (checking()) {
            <p class="py-8 text-center text-xs text-gray-400">
              Checking rent dues...
            </p>
          } @else if (!dues().length) {
            @if (raisedCount() > 0) {
              <div
                class="rounded-lg bg-emerald-50 px-3 py-3 text-xs text-emerald-700"
              >
                <p class="font-semibold">All raised rent is paid.</p>
                <p class="mt-0.5 text-[11px]">
                  No pending rent dues. Ending the lease makes the unit vacant.
                </p>
              </div>
            } @else {
              <div
                class="rounded-lg bg-gray-50 px-3 py-3 text-xs text-gray-600"
              >
                <p class="font-semibold text-gray-800">
                  No rent has been raised for this tenant yet.
                </p>
                <p class="mt-0.5 text-[11px]">
                  There are no rent dues to clear. Ending the lease makes the
                  unit vacant.
                </p>
              </div>
            }
            @if (depositPending() > 0) {
              <p
                class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-700"
              >
                {{ formatInr(depositPending()) }} of the security deposit was
                never collected.
              </p>
            }
          } @else {
            <div
              class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
              role="alert"
            >
              Rent is still pending. Clear all dues before ending this lease.
            </div>
            <ul
              class="divide-y divide-gray-100 rounded-lg border border-gray-100 text-xs"
            >
              @for (d of dues(); track d.id) {
                <li class="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    <span class="block font-semibold text-gray-900"
                      >{{ d.month }}
                      <span class="font-normal text-gray-400"
                        >· {{ d.kind }}</span
                      ></span
                    >
                    <span class="block text-[10px] text-gray-400"
                      >Due {{ formatDate(d.dueDate) }}</span
                    >
                  </span>
                  <span class="font-bold tabular-nums text-red-600">{{
                    formatInr(d.balance)
                  }}</span>
                </li>
              }
            </ul>
            <p
              class="mt-3 flex justify-between text-xs font-bold text-gray-900"
            >
              <span>Total pending</span
              ><span class="tabular-nums text-red-600">{{
                formatInr(total())
              }}</span>
            </p>
          }
        </div>

        <div
          class="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-3"
        >
          <button type="button" [class]="ui.btn" (click)="cancel.emit()">
            Cancel
          </button>
          @if (!checking() && dues().length) {
            <button
              type="button"
              [class]="ui.btnPrimary"
              (click)="collect.emit()"
            >
              Go to rent collection
            </button>
          } @else {
            <button
              type="button"
              [class]="ui.btnPrimary"
              [disabled]="checking() || busy()"
              (click)="confirm.emit()"
            >
              End lease
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class EndLeaseDialogComponent {
  name = input.required<string>();
  unit = input.required<string>();
  /** Unpaid dues of this tenant. Empty = nothing owed. */
  dues = input.required<PendingDue[]>();
  /** How many rent dues were ever raised for this tenant, paid or not */
  raisedCount = input(0);
  /** Security deposit still to be collected */
  depositPending = input(0);
  /** True while the dues are being fetched */
  checking = input(false);
  busy = input(false);
  confirm = output<void>();
  /** "Go to rent collection" */
  collect = output<void>();
  cancel = output<void>();

  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  total = () => this.dues().reduce((s, d) => s + d.balance, 0);
}
