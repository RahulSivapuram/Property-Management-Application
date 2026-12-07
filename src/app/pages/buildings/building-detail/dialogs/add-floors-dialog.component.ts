import { Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ModalComponent } from '../../../../shared/modal.component';
import { IconComponent } from '../../../../icon/icon.component';
import { UI } from '../../../../shared/ui';

@Component({
  selector: 'app-add-floors-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal
      heading="Add floors"
      subtitle="0 is the ground floor; negative numbers are basements."
      size="sm"
      (closed)="cancel.emit()"
    >
      <form
        id="addFloorsForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-2 gap-4"
      >
        <label [class]="ui.label">
          From floor
          <input
            type="number"
            formControlName="from"
            placeholder="0"
            [class]="ui.input"
          />
        </label>
        <label [class]="ui.label">
          To floor
          <input
            type="number"
            formControlName="to"
            placeholder="5"
            [class]="ui.input"
          />
        </label>
        @if (problem(); as p) {
          <p class="col-span-2" [class]="ui.error">{{ p }}</p>
        } @else {
          <p class="col-span-2" [class]="ui.hint">
            Floors that already exist are skipped.
          </p>
        }
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button
          type="submit"
          form="addFloorsForm"
          [class]="ui.btnPrimary"
          [disabled]="saving()"
        >
          @if (saving()) {
            <span
              class="spinner-border spinner-border-sm me-2"
              role="status"
            ></span>
            Adding...
          } @else {
            <app-icon name="Check" [size]="14" />
            Add
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class AddFloorsDialogComponent {
  readonly ui = UI;

  save = output<{ from: number; to: number }>();
  cancel = output<void>();
  saving = input(false);

  private tried = signal(false);

  form = new FormGroup({
    from: new FormControl<number | null>(null),
    to: new FormControl<number | null>(null),
  });

  problem(): string | null {
    const { from, to } = this.form.getRawValue();
    if (from == null || to == null)
      return this.tried() ? 'Enter both floor numbers.' : null;
    if (!Number.isInteger(from) || !Number.isInteger(to))
      return 'Floors must be whole numbers.';
    if (from > to) return '"From floor" cannot be above "To floor".';
    if (to - from > 100) return 'That is too many floors at once (max 100).';
    return null;
  }

  submit() {
    if (this.saving()) return;
    this.tried.set(true);
    const { from, to } = this.form.getRawValue();
    if (from == null || to == null || this.problem()) return;
    this.save.emit({ from, to });
  }
}
