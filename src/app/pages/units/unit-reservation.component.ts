import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Unit } from '../../models/unit.model';
import { environment } from '../../../environment';
import { BookingReceiptComponent } from './booking-receipt.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-unit-reservation',
  standalone: true,
  template: `
    <section
      class="mt-4 rounded-2xl border border-gray-100 bg-white p-5 text-xs shadow-sm"
    >
      <h2 class="mb-3 text-sm font-bold">Booking</h2>
      @if (error()) {
        <p class="mb-2 text-red-600" role="alert">{{ error() }}</p>
      }

      @for (r of list(); track r.id) {
        <div
          class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 py-2"
        >
          <span
            >{{ r.receiptNo }} · {{ r.name }} · ₹{{ r.amount }} ·
            {{ r.status }} · valid till {{ r.validUntil }}</span
          >
          @if (r.hasProof) {
            <button type="button" (click)="viewProof(r)">View proof</button>
          } @else {
            <label
              >Upload proof
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                (change)="upload(r.id, $any($event.target).files[0])"
            /></label>
          }
          <span class="flex gap-3">
            <button
              type="button"
              class="font-semibold text-[#a8203d]"
              (click)="selected.set(r)"
            >
              Receipt
            </button>
            @if (r.status === 'active') {
              <button type="button" class="text-gray-500" (click)="cancel(r)">
                Cancel booking
              </button>
            }
          </span>
        </div>
      }

      @if (unit().status === 'vacant' && !hasActive()) {
        <form
          class="mt-3 grid gap-5 sm:grid-cols-3"
          (submit)="$event.preventDefault(); reserve($any($event.target))"
        >
          <input
            name="name"
            required
            placeholder="Name"
            class="rounded-lg border p-2"
          />
          <input
            name="mobile"
            required
            pattern="[0-9]{10}"
            placeholder="Mobile"
            class="rounded-lg border p-2"
          />
          <input
            name="amount"
            type="number"
            required
            min="2000"
            placeholder="Booking amount"
            class="rounded-lg border p-2"
          />

          <label
            >Payment proof
            <input name="proof" type="file" accept=".pdf,.jpg,.jpeg,.png"
          /></label>
          <select name="mode" class="rounded-lg border p-2">
            <option>Cash</option>
            <option>UPI</option>
            <option>Bank transfer</option>
          </select>
          <label
            >Valid until
            <input
              name="validUntil"
              type="date"
              required
              class="rounded-lg border p-2"
          /></label>
          <button
            type="submit"
            [disabled]="reserving()"
            class="flex items-center justify-center gap-2 rounded-lg bg-[#a8203d] p-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            @if (reserving()) {
              <span
                class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              ></span>
              Saving...
            } @else {
              Reserve (non-refundable)
            }
          </button>
        </form>
      }

      @if (selected(); as r) {
        <app-booking-receipt
          [reservation]="r"
          [unitText]="unit().number + ', ' + unit().buildingName"
          (close)="selected.set(null)"
        />
      }
    </section>
  `,
  imports: [BookingReceiptComponent],
})
export class UnitReservationComponent implements OnInit {
  unit = input.required<Unit>();
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private url = `${environment.webserviceurl}reservations`;
  list = signal<any[]>([]);
  error = signal('');
  reserving = signal(false);
  selected = signal<any>(null);
  ngOnInit() {
    this.load();
  }

  hasActive() {
    return this.list().some((r) => r.status === 'active');
  }

  load() {
    this.http.get<any[]>(`${this.url}/unit/${this.unit().id}`).subscribe({
      next: (l) => this.list.set(l),
      error: (e) => this.fail(e),
    });
  }

  reserve(form: HTMLFormElement) {
    if (this.reserving()) return;

    const { proof, ...v } = Object.fromEntries(new FormData(form));

    const user = this.auth.user() as any;
    const role = user?.role?.role_name ?? user?.role_name ?? user?.role ?? '';

    const isAdmin = ['admin', 'super_admin'].includes(
      String(role).toLowerCase().replace(/\s+/g, '_'),
    );

    if (v['mode'] === 'Cash' && !isAdmin) {
      this.error.set('Only Admin and Super Admin can reserve using Cash.');
      return;
    }

    this.error.set('');
    this.reserving.set(true);

    this.http
      .post<any>(this.url, {
        ...v,
        unitId: this.unit().id,
        amount: Number(v['amount']),
      })
      .subscribe({
        next: (r) => {
          const file = proof as File;

          if (file?.size) {
            this.upload(r.id, file, true);
          } else {
            this.reserving.set(false);
            this.load();
          }
        },
        error: (e) => {
          this.reserving.set(false);
          this.fail(e);
        },
      });
  }

  upload(id: number, file?: File, fromReserve = false) {
    if (!file) {
      if (fromReserve) this.reserving.set(false);
      return;
    }

    const body = new FormData();
    body.append('file', file);

    this.http.post(`${this.url}/${id}/proof`, body).subscribe({
      next: () => {
        if (fromReserve) this.reserving.set(false);
        this.load();
      },
      error: (e) => {
        if (fromReserve) this.reserving.set(false);
        this.load();
        this.fail(e);
      },
    });
  }

  viewProof(r: any) {
    const w = window.open('', '_blank');
    this.http.get<{ url: string }>(`${this.url}/${r.id}/proof`).subscribe({
      next: ({ url }) => w && (w.location.href = url),
      error: (e) => {
        w?.close();
        this.fail(e);
      },
    });
  }

  cancel(r: any) {
    if (!confirm(`Cancel booking? ₹${r.amount} will NOT be refunded.`)) return;
    this.http.post(`${this.url}/${r.id}/cancel`, {}).subscribe({
      next: () => this.load(),
      error: (e) => this.fail(e),
    });
  }

  private fail(e: any) {
    const d = e.error?.detail;
    this.error.set(
      typeof d === 'string' ? d : (d?.[0]?.msg ?? 'Something went wrong.'),
    );
  }
}
