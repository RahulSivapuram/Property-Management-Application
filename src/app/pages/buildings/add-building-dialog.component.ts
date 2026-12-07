import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  Input,
  OnInit,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { map } from 'rxjs';

import { Building, NewBuilding } from '../../models/building';
import { THEME_COLORS } from '../../services/buildings.service';
import { ModalComponent } from '../../shared/modal.component';
import { IconComponent } from '../../icon/icon.component';
import { environment } from '../../../environment';
import { UI } from '../../shared/ui';
import { UsersService } from '../../services/users.service';

const normalize = (s: string) => s.trim().replace(/\s+/g, ' ');

const ERROR_MESSAGES: Record<string, Record<string, string>> = {
  name: {
    required: 'Enter a name.',
    minlength: 'The name needs at least 2 letters.',
    duplicate: 'A building with this name already exists.',
  },
  location: { required: 'Enter the location.' },
};

export interface BuildingConfig {
  types: readonly Building['type'][];
  themes: readonly Building['theme'][];
  amenities: readonly string[];
  floors: { min: number; max: number };
}

export const BUILDING_CONFIG = new InjectionToken<BuildingConfig>(
  'BUILDING_CONFIG',
  { providedIn: 'root', factory: () => environment.buildingConfig },
);

@Component({
  selector: 'app-add-building-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IconComponent, ModalComponent],
  template: `
    <app-modal
      heading="Add a building"
      subtitle="Add floors and units after saving."
      (closed)="cancel.emit()"
    >
      <form
        id="addBuildingForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2"
        novalidate
      >
        <label [class]="ui.label + ' sm:col-span-2'">
          <span>Building name <span [class]="ui.req">*</span></span>
          <input
            formControlName="name"
            placeholder="Sunrise Towers"
            autocomplete="off"
            [class]="ui.input"
          />
          @if (errorOf('name'); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </label>

        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <span class="text-xs font-semibold text-gray-800">Type</span>
          <div [class]="ui.segWrap" role="radiogroup" aria-label="Type">
            @for (t of types; track t) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="value().type === t"
                [class]="
                  ui.segBtn + ' ' + (value().type === t ? ui.segOn : ui.segOff)
                "
                (click)="form.controls.type.setValue(t)"
              >
                {{ t }}
              </button>
            }
          </div>
        </div>

        <label [class]="ui.label + ' sm:col-span-2'">
          <span>Location <span [class]="ui.req">*</span></span>
          <input
            formControlName="location"
            placeholder="Kondapur, Hyderabad"
            [class]="ui.input"
          />
          @if (errorOf('location'); as e) {
            <span [class]="ui.error">{{ e }}</span>
          }
        </label>

        <label [class]="ui.label">
          Floors
          <input
            type="number"
            [min]="floorLimits.min"
            [max]="floorLimits.max"
            formControlName="floors"
            [class]="ui.input"
          />
          @if (floorsError(); as e) {
            <span [class]="ui.error">{{ e }}</span>
          } @else {
            <span [class]="ui.hint">The ground floor counts as one.</span>
          }
        </label>

        <select formControlName="manager" [class]="ui.input">
          <option value="" [selected]="true">Managers</option>
          @for (m of managers(); track m.id) {
            <option [value]="m.id">{{ m.name }}</option>
          }
        </select>

        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <span class="text-xs font-semibold text-gray-800">Card colour</span>
          <div
            class="flex items-center gap-2.5"
            role="radiogroup"
            aria-label="Card colour"
          >
            @for (t of themes; track t) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="value().theme === t"
                [attr.aria-label]="t"
                [class]="swatchClass()[t]"
                (click)="form.controls.theme.setValue(t)"
              ></button>
            }
          </div>
        </div>

        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <span class="text-xs font-semibold text-gray-800">Amenities</span>
          <div class="flex flex-wrap gap-1.5">
            @for (a of amenityChoices(); track a) {
              <button
                type="button"
                [class]="chipClass()[a]"
                [attr.aria-pressed]="selected().has(a)"
                (click)="toggle(a)"
              >
                {{ a }}
              </button>
            }
          </div>
          <input
            #extra
            placeholder="Something else? Type it and press Enter"
            [class]="ui.input"
            (keydown.enter)="addExtra($event, extra)"
            (blur)="addExtra(null, extra)"
          />
        </div>
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button
          type="submit"
          form="addBuildingForm"
          [disabled]="saving"
          class="bg-[#a8203d] hover:bg-[#8a1a32] text-white px-4 py-2 rounded-lg font-semibold text-sm shadow-sm transition-colors flex items-center gap-1.5 mt-2"
        >
          @if (saving) {
            <span
              class="spinner-border spinner-border-sm me-2"
              role="status"
            ></span>
            Creating...
          } @else {
            Add Building
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class AddBuildingDialogComponent implements OnInit {
  private readonly config = inject(BUILDING_CONFIG);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly ui = UI;
  readonly types = this.config.types;
  readonly themes = this.config.themes;
  readonly floorLimits = this.config.floors;
  private readonly users_service = inject(UsersService);

  managers = this.users_service.managers;
  buildings = input.required<Building[]>();
  save = output<NewBuilding>();
  cancel = output<void>();

  @Input() saving = false;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    type: [this.config.types[0]],
    location: ['', Validators.required],
    floors: new FormControl<number | null>(1, [
      Validators.required,
      Validators.min(this.config.floors.min),
      Validators.max(this.config.floors.max),
      Validators.pattern(/^\d+$/),
    ]),
    manager: [''],
    theme: [this.config.themes[0]],
    amenities: [[] as string[]],
  });

  value = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  selected = computed(() => new Set(this.value().amenities));

  amenityChoices = computed(() => [
    ...new Set([...this.config.amenities, ...this.value().amenities]),
  ]);

  chipClass = computed(() => {
    const sel = this.selected();
    return Object.fromEntries(
      this.amenityChoices().map((a) => [a, chip(sel.has(a))]),
    );
  });

  swatchClass = computed(() => {
    const current = this.value().theme;
    return Object.fromEntries(
      this.themes.map((t) => [t, swatch(t, t === current)]),
    ) as Record<Building['theme'], string>;
  });

  ngOnInit() {
    const { name, theme } = this.form.controls;
    name.addValidators(this.uniqueName());
    name.updateValueAndValidity({ emitEvent: false });

    if (!this.users_service.users().length) {
      this.users_service.getRoles().then(() => this.users_service.getUsers());
    }

    const used = new Set(this.buildings().map((b) => b.theme));
    theme.setValue(
      this.themes.find((t) => !used.has(t)) ??
        this.themes[this.buildings().length % this.themes.length],
    );
  }

  private uniqueName(): ValidatorFn {
    return (c: AbstractControl): ValidationErrors | null => {
      const n = normalize(c.value ?? '').toLowerCase();
      return n && this.buildings().some((b) => b.name.toLowerCase() === n)
        ? { duplicate: true }
        : null;
    };
  }

  errorOf(field: 'name' | 'location'): string | null {
    const c = this.form.controls[field];
    if (!c.errors || !(c.touched || c.dirty)) return null;
    const key = Object.keys(c.errors)[0];
    return ERROR_MESSAGES[field][key] ?? null;
  }

  floorsError(): string | null {
    const c = this.form.controls.floors;
    if (!c.errors || !(c.touched || c.dirty)) return null;
    if (c.errors['required'])
      return 'Enter the number of floors, or 0 if unsure.';
    return `Use a whole number from ${this.floorLimits.min} to ${this.floorLimits.max}.`;
  }

  toggle(a: string) {
    const ctrl = this.form.controls.amenities;
    ctrl.setValue(
      this.selected().has(a)
        ? ctrl.value.filter((x) => x !== a)
        : [...ctrl.value, a],
    );
  }

  addExtra(e: Event | null, input: HTMLInputElement) {
    e?.preventDefault();
    const v = normalize(input.value);
    input.value = '';
    const ctrl = this.form.controls.amenities;
    if (v && !ctrl.value.some((a) => a.toLowerCase() === v.toLowerCase())) {
      ctrl.setValue([...ctrl.value, v]);
    }
  }

  submit() {
    if (this.saving) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.save.emit({
      name: normalize(v.name),
      type: v.type,
      location: v.location.trim(),
      floors: v.floors ?? 0,
      manager: Number(v.manager),
      theme: v.theme,
      amenities: v.amenities.length ? v.amenities : undefined,
    });
  }
}

function swatch(t: Building['theme'], on: boolean): string {
  return `h-8 w-8 rounded-full transition ${THEME_COLORS[t]?.bg ?? ''} ${
    on ? 'ring-2 ring-offset-2 ring-gray-900' : 'opacity-80 hover:opacity-100'
  }`;
}

function chip(on: boolean): string {
  return `rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
    on
      ? 'border-[#a8203d] bg-red-50 text-[#a8203d]'
      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
  }`;
}
