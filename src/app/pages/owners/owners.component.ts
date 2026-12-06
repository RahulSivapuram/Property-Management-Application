import { Component, inject, signal } from '@angular/core';
import { OwnerService } from '../../services/owner.service';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { environment } from '../../../environment';
import { AuthService } from '../../services/auth.service';
import { Owner } from '../../models/owner';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-owners',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './owners.component.html',
  styleUrl: './owners.component.css',
})
export class OwnersComponent {
  private service = inject(OwnerService);
  private authService = inject(AuthService);
  owners = this.service.owners;
  private fb = inject(FormBuilder);
  showOwnerModal = signal(false);
  private notify = inject(NotificationService);

  property_name = environment.BUSINESS.name;

  ownerForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    legal_name: ['', [Validators.maxLength(200)]],
    contact_person: ['', [Validators.maxLength(150)]],
    phone: ['', [Validators.maxLength(20)]],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    whatsapp_number: ['', [Validators.maxLength(20)]],

    gstin: [
      '',
      [
        Validators.maxLength(15),
        Validators.pattern(
          /^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
        ),
      ],
    ],

    pan: [
      '',
      [
        Validators.maxLength(10),
        Validators.pattern(/^$|^[A-Z]{5}[0-9]{4}[A-Z]$/),
      ],
    ],

    address: [''],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    upi_id: ['', [Validators.maxLength(100)]],

    rent_due_day: [
      1,
      [Validators.required, Validators.min(1), Validators.max(31)],
    ],

    late_fee: [0, [Validators.required, Validators.min(0)]],

    theme: ['willow'],
    is_active: [true],
  });

  async ngOnInit() {
    this.owners.set(await this.service.getOwners());

    console.log('Owners :', this.owners());
  }

  getInitials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase())
      .join('');
  }

  openOwnerModal() {
    this.ownerForm.reset({
      name: '',
      legal_name: '',
      contact_person: '',
      phone: '',
      email: '',
      whatsapp_number: '',
      gstin: '',
      pan: '',
      address: '',
      city: '',
      upi_id: '',
      rent_due_day: 1,
      late_fee: 0,
      theme: 'willow',
      is_active: true,
    });

    this.showOwnerModal.set(true);
  }

  closeOwnerModal() {
    this.showOwnerModal.set(false);
  }

  async saveOwner() {
    try {
      if (this.ownerForm.invalid) {
        this.ownerForm.markAllAsTouched();
        this.notify.warning('Invalid Form !!!');
        return;
      }

      const ownerData = this.ownerForm.getRawValue();
      await this.service.addOwner(ownerData, this.authService.role());
      this.closeOwnerModal();
    } catch (e) {
      console.log(e);
    }
  }
}
