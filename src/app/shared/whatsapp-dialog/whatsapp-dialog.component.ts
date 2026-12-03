import {
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { UI } from '../ui';
import { tenDigitMobile, whatsappUrl } from '../whatsapp';

@Component({
  selector: 'app-whatsapp-dialog',
  standalone: true,
  templateUrl: './whatsapp-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class WhatsappDialogComponent implements OnInit {
  /** Starting values. The person can change both. */

  heading = input('Send on WhatsApp');
  mobile = input.required<string>();
  message = input.required<string>();
  cancel = output<void>();
  sent = output<void>();

  readonly ui = UI;

  phone = signal('');
  text = signal('');
  tried = signal(false);

  valid = computed(() => tenDigitMobile(this.phone()) !== null);

  ngOnInit() {
    this.phone.set(this.mobile());
    this.text.set(this.message());
  }

  onPhone(e: Event) {
    this.phone.set((e.target as HTMLInputElement).value);
  }

  onText(e: Event) {
    this.text.set((e.target as HTMLTextAreaElement).value);
  }

  open() {
    const url = whatsappUrl(this.phone(), this.text());
    if (!url) {
      this.tried.set(true);
      return;
    }
    window.open(url, '_blank', 'noopener');
    this.sent.emit();
  }
}
