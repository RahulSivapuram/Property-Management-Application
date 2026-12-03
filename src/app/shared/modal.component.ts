import {
  Component,
  HostListener,
  computed,
  input,
  output,
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-[2px]"
      (mousedown)="onBackdrop($event)"
    >
      <section
        [class]="panelClass()"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="heading()"
      >
        <header
          class="flex items-start justify-between border-b border-gray-100 px-5 py-4"
        >
          <div>
            <h2 class="text-base font-bold text-gray-900">{{ heading() }}</h2>
            @if (subtitle()) {
              <p class="mt-0.5 text-[11px] text-gray-400">{{ subtitle() }}</p>
            }
          </div>
          <button
            type="button"
            class="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
            (click)="closed.emit()"
          >
            <app-icon name="X" [size]="16" />
          </button>
        </header>

        <div class="overflow-y-auto px-5 py-4">
          <ng-content />
        </div>

        <ng-content select="[footer]" />
      </section>
    </div>
  `,
})
export class ModalComponent {
  heading = input.required<string>();
  subtitle = input('');
  size = input<'sm' | 'md' | 'lg'>('md');
  closed = output<void>();

  panelClass = computed(() => {
    const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-xl' }[
      this.size()
    ];
    return `flex max-h-[calc(100vh-2rem)] w-full flex-col rounded-2xl bg-white shadow-2xl ${width}`;
  });

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closed.emit();
  }

  onBackdrop(e: MouseEvent) {
    if (e.target === e.currentTarget) this.closed.emit();
  }
}
