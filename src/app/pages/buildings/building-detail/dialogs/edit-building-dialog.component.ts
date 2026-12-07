import { Component, OnInit, inject, input, output } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ModalComponent } from '../../../../shared/modal.component';
import { Building } from '../../../../models/building';
import { IconComponent } from '../../../../icon/icon.component';
import { UI } from '../../../../shared/ui';
import { UsersService } from '../../../../services/users.service';

export type BuildingChanges = Pick<
  Building,
  'name' | 'type' | 'location' | 'amenities'
> & { managerId: number | null };

@Component({
  selector: 'app-edit-building-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal
      heading="Edit building"
      subtitle="Name, type, location and who looks after it."
      (closed)="cancel.emit()"
    >
      <form
        id="editBuildingForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2"
      >
        <label [class]="ui.label + ' sm:col-span-2'">
          <span>Building name <span [class]="ui.req">*</span></span>
          <input formControlName="name" [class]="ui.input" />
          @if (form.controls.name.invalid && form.controls.name.touched) {
            <span [class]="ui.error">Enter a name.</span>
          }
        </label>

        <label [class]="ui.label">
          Type
          <select formControlName="type" [class]="ui.input">
            @for (t of types; track t) {
              <option [value]="t">{{ t }}</option>
            }
          </select>
        </label>

        <label [class]="ui.label">
          Manager
          <select formControlName="managerId" [class]="ui.input">
            <option [ngValue]="null">No manager</option>

            @for (m of managers(); track m.id) {
              <option [ngValue]="m.id">{{ m.name }}</option>
            }
          </select>
        </label>

        <label [class]="ui.label + ' sm:col-span-2'">
          <span>Location <span [class]="ui.req">*</span></span>
          <input
            formControlName="location"
            placeholder="Kondapur, Hyderabad"
            [class]="ui.input"
          />
          @if (
            form.controls.location.invalid && form.controls.location.touched
          ) {
            <span [class]="ui.error">Enter the location.</span>
          }
        </label>

        <label [class]="ui.label + ' sm:col-span-2'">
          Amenities
          <input
            formControlName="amenities"
            placeholder="Street front, Escalator, Parking, Security"
            [class]="ui.input"
          />
          <span [class]="ui.hint">Separate with commas</span>
        </label>
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button
          type="submit"
          form="editBuildingForm"
          [class]="ui.btnPrimary"
          [disabled]="saving() || form.invalid"
        >
          @if (saving()) {
            <span
              class="spinner-border spinner-border-sm me-2"
              role="status"
            ></span>
            Saving...
          } @else {
            <app-icon name="Check" [size]="14" />
            Save
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class EditBuildingDialogComponent implements OnInit {
  readonly ui = UI;
  readonly types: Building['type'][] = [
    'Residential',
    'Commercial',
    'mixed_use',
  ];

  saving = input(false);
  users_service = inject(UsersService);
  managers = this.users_service.managers;
  building = input.required<Building>();
  save = output<BuildingChanges>();
  cancel = output<void>();

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    type: new FormControl<Building['type']>('Residential', {
      nonNullable: true,
    }),
    managerId: new FormControl<any | null>(null),
    location: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    amenities: new FormControl('', { nonNullable: true }),
  });

  ngOnInit() {
    const b: any = this.building();
    console.log('edit building : ', b);

    if (!this.users_service.users().length) {
      this.users_service.getRoles().then(() => this.users_service.getUsers());
    }

    this.form.setValue({
      name: b.name,
      type: b.building_type ?? b.type,
      managerId: b.managerId ?? b.manager_id ?? null,
      location: b.location,
      amenities: (b.amenities ?? []).join(', '),
    });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({
      name: v.name.trim(),
      type: v.type,
      managerId: v.managerId,
      location: v.location.trim(),
      amenities: v.amenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  }
}
