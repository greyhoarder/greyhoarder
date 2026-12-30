import { Component, input } from '@angular/core';
import type { Paint } from '@greyhoarder/domain/painting';
import { PAINT_KIND_LABELS } from '../../util/paint-kind-labels';
import { PaintSwatch } from '../paint-swatch/paint-swatch';

/** The paints to have at hand, one per line with brand, range and kind. */
@Component({
  selector: 'app-paint-list',
  imports: [PaintSwatch],
  template: `
    <ul class="overflow-hidden rounded-xl border bg-card">
      @for (paint of paints(); track paint.id) {
        <li class="flex items-center gap-3 px-4 py-3 text-sm not-first:border-t" data-testid="paint-list-paint">
          <app-paint-swatch class="size-6" [kind]="paint.kind" [hex]="paint.hex" />
          <div class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium">{{ paint.name }}</span>
            <span class="truncate text-muted-foreground">
              @if (paint.brand) {
                {{ paint.brand }} · {{ paint.range }}
              } @else {
                Your own
              }
            </span>
          </div>
          <span class="text-muted-foreground">{{ kindLabels[paint.kind] }}</span>
        </li>
      }
    </ul>
  `,
})
export class PaintList {
  readonly paints = input.required<readonly Paint[]>();

  protected readonly kindLabels = PAINT_KIND_LABELS;
}
