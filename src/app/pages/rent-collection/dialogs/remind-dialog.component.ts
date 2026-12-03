import { Component, computed, input, output, signal } from '@angular/core';
import { DUE_STATUS, DueView } from '../../../models/rent.model';
import { avatarClass, initials } from '../../../models/tenant.model';
import { formatInr } from '../../../shared/inr.pipe';
import { reminderMessage } from '../../../shared/messages';
import { ModalComponent } from '../../../shared/modal.component';
import { UI } from '../../../shared/ui';
import { IconComponent } from '../../../icon/icon.component';
import { whatsappUrl } from '../../../shared/whatsapp';

@Component({
  selector: 'app-remind-dialog',
  standalone: true,
  imports: [ModalComponent, IconComponent],
  template: `
    <app-modal
      [heading]="heading()"
      subtitle="WhatsApp sends one chat at a time: tap Send for each. Every message has their own amount and due date."
      (closed)="cancel.emit()"
    >
      <ul class="flex flex-col gap-2">
        @for (v of targets(); track v.due.id) {
          <li
            class="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-2.5 shadow-sm"
          >
            <span
              [class]="
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white ' +
                avatar(v.tenantName)
              "
              >{{ initials(v.tenantName) }}</span
            >
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-bold text-gray-900">
                {{ v.tenantName }}
              </p>
              <p class="truncate text-[10px] text-gray-500">
                {{ v.unitNumber }} · {{ formatInr(v.balance) }} ·
                {{ status[v.status].label }}
              </p>
            </div>
            @if (done().has(v.due.id)) {
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700"
                (click)="send(v)"
              >
                <app-icon name="Check" [size]="12" /> Sent
              </button>
            } @else {
              <button type="button" [class]="ui.waSm" (click)="send(v)">
                <app-icon name="MessageCircle" [size]="12" /> Send
              </button>
            }
          </li>
        } @empty {
          <li class="py-8 text-center text-sm text-gray-400">
            Nobody has a balance to remind.
          </li>
        }
      </ul>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Close
        </button>
      </div>
    </app-modal>
  `,
})
export class RemindDialogComponent {
  readonly ui = UI;
  readonly status = DUE_STATUS;
  readonly formatInr = formatInr;
  readonly initials = initials;
  readonly avatar = avatarClass;

  targets = input.required<DueView[]>();
  sent = output<number>();
  done = signal(new Set<number>());
  cancel = output<void>();

  heading = computed(() => {
    const n = this.targets().length;
    return `Remind ${n} ${n === 1 ? 'tenant' : 'tenants'} on WhatsApp`;
  });

  send(v: DueView) {
    const url = whatsappUrl(v.mobile, reminderMessage(v));
    if (!url) return;
    window.open(url, '_blank', 'noopener');
    this.done.update((s) => new Set(s).add(v.due.id));
    this.sent.emit(v.due.id);
  }
}
