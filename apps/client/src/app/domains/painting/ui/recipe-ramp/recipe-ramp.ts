import { Component, computed, input } from '@angular/core';
import type { RecipeStep, Technique } from '@greyhoarder/domain/painting';
import { stepColor } from '../../util/step-color';

/** How much of the surface a technique covers, so an edge highlight stays a thin line. */
const WIDTHS: Readonly<Record<Technique, number>> = {
  basecoat: 5,
  'contrast-coat': 5,
  layer: 3,
  blend: 3,
  wash: 2,
  glaze: 2,
  drybrush: 2,
  sponge: 1.6,
  'edge-highlight': 1.2,
};

/** The steps of a recipe as bands of color in their order, each with the texture of its paint. Decorative. */
@Component({
  selector: 'app-recipe-ramp',
  template: `
    @for (band of bands(); track $index) {
      <span [attr.data-look]="band.texture" [style.flex-grow]="band.width" [style.--paint]="band.color"></span>
    }
  `,
  styles: `
    [data-look~='opaque'],
    [data-look~='ink'] {
      background: var(--paint);
    }
    [data-look~='metallic'] {
      --dark: color-mix(in oklab, var(--paint) 58%, black);
      --shine: color-mix(in oklab, var(--paint) 18%, white);
      background: repeating-linear-gradient(
        115deg,
        var(--dark) 0,
        var(--paint) 16px,
        var(--paint) 24px,
        var(--shine) 24px 30px,
        var(--paint) 30px 36px,
        var(--dark) 52px
      );
    }
    [data-look~='wash'] {
      background: linear-gradient(
        to bottom,
        color-mix(in oklab, var(--paint) 28%, var(--card)) 0 45%,
        var(--paint) 45%
      );
    }
    [data-look~='contrast'] {
      background: linear-gradient(
        to bottom right,
        color-mix(in oklab, var(--paint) 55%, white) 50%,
        color-mix(in oklab, var(--paint) 72%, black) 50.5%
      );
    }
    [data-look~='dry'] {
      background: repeating-linear-gradient(to bottom, var(--paint) 0 3px, var(--card) 3px 5px);
    }
    [data-look~='texture'] {
      --grain: color-mix(in oklab, var(--paint) 45%, white);
      background:
        radial-gradient(circle at 30% 30%, var(--grain) 0 1.3px, transparent 1.8px) 0 0 / 9px 9px,
        radial-gradient(circle at 70% 75%, var(--grain) 0 1px, transparent 1.5px) 0 0 / 7px 7px,
        var(--paint);
    }
    [data-look~='clear'],
    [data-look~='unknown'] {
      color: var(--muted-foreground);
      background: repeating-linear-gradient(
        -45deg,
        var(--muted) 0 6px,
        color-mix(in oklab, currentColor 22%, var(--muted)) 6px 12px
      );
    }
  `,
  host: { class: 'flex overflow-hidden', 'aria-hidden': 'true' },
})
export class RecipeRamp {
  readonly steps = input.required<readonly RecipeStep[]>();

  protected readonly bands = computed(() =>
    this.steps().map((step) => {
      const color = stepColor(step);

      return { color, texture: color === undefined ? 'unknown' : step.paint.kind, width: WIDTHS[step.technique] };
    }),
  );
}
