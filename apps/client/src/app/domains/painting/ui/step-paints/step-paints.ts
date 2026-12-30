import { Component, input } from '@angular/core';
import type { StepDraft } from '@greyhoarder/domain/painting';
import { PAINT_KIND_LABELS } from '../../util/paint-kind-labels';
import { PaintSwatch } from '../paint-swatch/paint-swatch';

/** The paint of a step with its kind, or both paints of a mix with their ratio; nothing without a paint. */
@Component({
  selector: 'app-step-paints',
  imports: [PaintSwatch],
  template: `
    @if (step().paint; as paint) {
      <span class="inline-flex items-center gap-1.5">
        <app-paint-swatch class="size-4" [kind]="paint.kind" [hex]="paint.hex" />
        {{ paint.name }}
      </span>
      @if (step().mix; as mix) {
        <span class="text-muted-foreground" aria-hidden="true">+</span>
        <span class="inline-flex items-center gap-1.5">
          <app-paint-swatch class="size-4" [kind]="mix.paint.kind" [hex]="mix.paint.hex" />
          {{ mix.paint.name }}
        </span>
        <span class="text-muted-foreground tabular-nums">{{ mix.ratio[0] }}:{{ mix.ratio[1] }}</span>
      } @else {
        <span class="text-muted-foreground">{{ kindLabels[paint.kind] }}</span>
      }
    }
  `,
  host: { class: 'flex flex-wrap items-center gap-x-2 gap-y-1 text-sm' },
})
export class StepPaints {
  readonly step = input.required<StepDraft>();

  protected readonly kindLabels = PAINT_KIND_LABELS;
}
