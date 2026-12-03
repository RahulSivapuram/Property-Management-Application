import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RentService } from '../../../services/rent.service';
import { WorkspaceService } from '../../../services/workspace.service';
import { monthLabel } from '../../../shared/dates';
import { formatInr } from '../../../shared/inr.pipe';
import { ModalComponent } from '../../../shared/modal.component';
import { UI } from '../../../shared/ui';
import { IconComponent } from '../../../icon/icon.component';

@Component({
  selector: 'app-raise-rent-dialog',
  standalone: true,
  imports: [ModalComponent, IconComponent],
  template: `
    <app-modal
      heading="Raise rent"
      [subtitle]="scopeText()"
      size="sm"
      (closed)="cancel.emit()"
    >
      <div class="flex flex-col gap-4">
        <label [class]="ui.label">
          Month
          <select
            [class]="ui.input"
            (change)="month.set($any($event.target).value)"
          >
            @for (m of months(); track m.value) {
              <option [value]="m.value" [selected]="m.value === month()">
                {{ m.label }}
              </option>
            }
          </select>
        </label>

        <div
          class="rounded-lg border border-gray-100 bg-gray-50 px-3 py-3 text-xs text-gray-700"
        >
          @if (preview().toRaise.length) {
            <p>
              <b>{{ preview().toRaise.length }}</b>
              {{ preview().toRaise.length === 1 ? 'tenant' : 'tenants' }} will
              be charged a total of <b>{{ formatInr(preview().total) }}</b
              >.
            </p>
          } @else {
            <p class="font-semibold text-gray-900">
              Nothing to raise for {{ label() }}.
            </p>
          }
          @if (preview().skipped) {
            <p class="mt-1 text-gray-500">
              {{ preview().skipped }} already
              {{ preview().skipped === 1 ? 'has' : 'have' }} rent for this month
              and {{ preview().skipped === 1 ? 'is' : 'are' }} skipped.
            </p>
          }
        </div>

        <p [class]="ui.hint">
          Each tenant is charged rent plus maintenance. The due date is that
          tenant's own due day.
        </p>
      </div>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button
          type="button"
          [class]="ui.btnPrimary"
          [disabled]="!preview().toRaise.length"
          (click)="raise.emit(month())"
        >
          <app-icon name="Check" [size]="14" /> Raise rent for {{ label() }}
        </button>
      </div>
    </app-modal>
  `,
})
export class RaiseRentDialogComponent implements OnInit {
  private rent_service = inject(RentService);
  private workspace = inject(WorkspaceService);

  readonly ui = UI;
  readonly formatInr = formatInr;

  months = input.required<{ value: string; label: string }[]>();
  initialMonth = input.required<string>();
  /** Name of the picked building, or null for all buildings */
  buildingName = input<string | null>(null);

  raise = output<string>();
  cancel = output<void>();

  month = signal('');
  label = computed(() => monthLabel(this.month()));
  preview = computed(() =>
    this.rent_service.raisePreview(
      this.month(),
      this.workspace.buildingFilter(),
    ),
  );
  scopeText = computed(() =>
    this.buildingName()
      ? `Creates the month's rent for tenants of ${this.buildingName()}.`
      : `Creates the month's rent for every active tenant.`,
  );

  ngOnInit() {
    this.month.set(this.initialMonth());
  }
}
