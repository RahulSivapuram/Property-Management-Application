import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-placeholder',
  template: `
    <p class="eyebrow">WILLOW</p>
    <h1>{{ title }}</h1>
    <p class="sub">This screen is coming soon.</p>
  `,
  styles: [
    `
      .eyebrow {
        margin: 0;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.12em;
        color: #b3202a;
      }
      h1 {
        margin: 2px 0 4px;
        font-size: 26px;
      }
      .sub {
        margin: 0;
        color: #6b7280;
        font-size: 13px;
      }
    `,
  ],
})
export class Placeholder {
  title = inject(ActivatedRoute).snapshot.data['title'];
}
