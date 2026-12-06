import {
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  ID_TYPES,
  DEPOSIT_MODES,
  Tenant,
  TenantInput,
} from '../../../models/tenant.model';
import { formatInr } from '../../../shared/inr.pipe';
import { UI } from '../../../shared/ui';
import { tenDigitMobile } from '../../../shared/whatsapp';

export type TenantChanges = Partial<Record<keyof TenantInput, any>>;

interface Field {
  k: string;
  l: string;
  t: 'text' | 'tel' | 'email' | 'number' | 'date' | 'select';
  req?: boolean;
  span?: boolean;
  opts?: readonly string[];
}

const num = (s: string) => Number(String(s).replace(/,/g, '').trim());

@Component({
  selector: 'app-edit-tenant-dialog',
  standalone: true,
  templateUrl: './edit-tenant-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class EditTenantDialogComponent implements OnInit {
  tenant = input.required<Tenant>();
  error = input<string | null>(null);
  save = output<TenantChanges>();
  cancel = output<void>();

  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';
  readonly lbl = 'mb-1 block text-[10px] font-bold text-gray-700';

  readonly sections: { title: string; fields: Field[] }[] = [
    {
      title: 'Tenant details',
      fields: [
        { k: 'name', l: "Tenant's name", t: 'text', req: true, span: true },
        { k: 'mobile', l: 'Mobile (WhatsApp)', t: 'tel', req: true },
        { k: 'email', l: 'Email', t: 'email' },
        { k: 'idType', l: 'ID type', t: 'select', opts: ID_TYPES },
        { k: 'idNumber', l: 'ID number', t: 'text' },
        { k: 'worksAt', l: 'Works at', t: 'text' },
        { k: 'occupants', l: 'People living or working here', t: 'number' },
      ],
    },
    {
      title: 'Lease and rent',
      fields: [
        { k: 'leaseStart', l: 'Lease starts', t: 'date', req: true },
        { k: 'leaseEnd', l: 'Lease ends', t: 'date', req: true },
        { k: 'monthlyRent', l: 'Monthly rent (₹)', t: 'number', req: true },
        { k: 'maintenance', l: 'Maintenance (₹ per month)', t: 'number' },
        { k: 'rentDueDay', l: 'Rent due on day (1 to 28)', t: 'number' },
        { k: 'annualHikePct', l: 'Yearly increase (%)', t: 'number' },
      ],
    },
    {
      title: 'Security deposit',
      fields: [
        { k: 'securityDeposit', l: 'Deposit (₹)', t: 'number' },
        { k: 'depositReceived', l: 'Received so far (₹)', t: 'number' },
        { k: 'depositMode', l: 'Paid by', t: 'select', opts: DEPOSIT_MODES },
        { k: 'depositDate', l: 'Received on', t: 'date' },
      ],
    },
  ];

  form = signal<Record<string, string>>({});
  showErrors = signal(false);

  ngOnInit() {
    const t: any = this.tenant();
    const s = (v: unknown) => (v == null ? '' : String(v));
    this.form.set({
      name: s(t.name),
      mobile: s(t.mobile),
      email: s(t.email),
      idType: s(t.idType),
      idNumber: s(t.idNumber),
      worksAt: s(t.worksAt),
      occupants: s(t.occupants),
      leaseStart: s(t.leaseStart),
      leaseEnd: s(t.leaseEnd),
      monthlyRent: s(t.monthlyRent),
      maintenance: s(t.maintenance),
      rentDueDay: s(t.rentDueDay),
      annualHikePct: s(t.annualHikePct),
      securityDeposit: s(t.securityDeposit),
      depositReceived: s(t.depositReceived),
      depositMode: s(t.depositMode) || DEPOSIT_MODES[0],
      depositDate: s(t.depositDate),
    });
  }

  val = (k: string) => this.form()[k] ?? '';

  on(k: string, e: Event) {
    const v = (e.target as HTMLInputElement | HTMLSelectElement).value;
    this.form.update((f) => ({ ...f, [k]: v }));
  }

  errs = computed(() => {
    const f = this.form();
    const e: Record<string, string> = {};
    if (!f['name']?.trim()) e['name'] = "Enter the tenant's name.";
    if (!tenDigitMobile(f['mobile'] ?? ''))
      e['mobile'] = 'Enter a valid 10-digit mobile number.';
    if (f['email']?.trim() && !/^\S+@\S+\.\S+$/.test(f['email'].trim()))
      e['email'] = 'Enter a valid email address.';
    const people = num(f['occupants']);
    if (!Number.isInteger(people) || people < 1)
      e['occupants'] = 'At least 1 person.';
    if (!f['leaseStart']) e['leaseStart'] = 'Pick the lease start date.';
    if (!f['leaseEnd']) e['leaseEnd'] = 'Pick the lease end date.';
    else if (f['leaseStart'] && f['leaseEnd'] <= f['leaseStart'])
      e['leaseEnd'] = 'The lease must end after it starts.';
    if (!(num(f['monthlyRent']) > 0))
      e['monthlyRent'] = 'Enter the monthly rent.';
    if (f['maintenance']?.trim() && !(num(f['maintenance']) >= 0))
      e['maintenance'] = 'Enter 0 or more.';
    const day = num(f['rentDueDay']);
    if (!Number.isInteger(day) || day < 1 || day > 28)
      e['rentDueDay'] = 'Pick a day from 1 to 28.';
    const hike = num(f['annualHikePct']);
    if (f['annualHikePct']?.trim() && !(hike >= 0 && hike <= 100))
      e['annualHikePct'] = 'Enter 0 to 100.';
    const dep = num(f['securityDeposit']),
      got = num(f['depositReceived']);
    if (f['securityDeposit']?.trim() === '' || !(dep >= 0))
      e['securityDeposit'] = 'Enter the deposit (0 if none).';
    if (!(got >= 0)) e['depositReceived'] = 'Enter 0 or more.';
    else if (got > dep) e['depositReceived'] = 'More than the deposit amount.';
    if (got > 0 && !f['depositDate'])
      e['depositDate'] = 'Pick the date it was received.';
    return e;
  });

  pending = computed(() =>
    Math.max(
      0,
      (num(this.val('securityDeposit')) || 0) -
        (num(this.val('depositReceived')) || 0),
    ),
  );

  submit() {
    if (Object.keys(this.errs()).length) {
      this.showErrors.set(true);
      return;
    }
    const f = this.form();
    const received = num(f['depositReceived']) || 0;
    this.save.emit({
      name: f['name'].trim(),
      mobile: tenDigitMobile(f['mobile'])!,
      email: f['email'].trim() || null,
      idType: f['idType'] || null,
      idNumber: f['idNumber'].trim() || null,
      worksAt: f['worksAt'].trim() || null,
      occupants: num(f['occupants']),
      leaseStart: f['leaseStart'],
      leaseEnd: f['leaseEnd'],
      monthlyRent: num(f['monthlyRent']),
      maintenance: num(f['maintenance']) || 0,
      rentDueDay: num(f['rentDueDay']),
      annualHikePct: num(f['annualHikePct']) || 0,
      securityDeposit: num(f['securityDeposit']),
      depositReceived: received,
      depositMode: received > 0 ? f['depositMode'] : null,
      depositDate: received > 0 ? f['depositDate'] : null,
    });
  }
}
