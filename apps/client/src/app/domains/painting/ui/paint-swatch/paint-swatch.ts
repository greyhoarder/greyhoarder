import { Component, computed, input } from '@angular/core';
import type { PaintKind } from '@greyhoarder/domain/catalog';

const CIRCLE = 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z';
const HEXAGON = 'M12 1L21.5 6.5V17.5L12 23L2.5 17.5V6.5Z';
const DROP = 'M12 .8C12 .8 20.8 10 20.8 14.8A8.8 8.4 0 0 1 3.2 14.8C3.2 10 12 .8 12 .8Z';

const SPLAT =
  'M12 1L14.6 4.6L18.8 2.9L18.9 7.4L23 9.3L20.3 12.7L22.4 16.8L18 17.6L16.9 22L12.8 19.9L9 23L7.5 18.8L2.7 19.2L4.2 14.7L1 11.5L4.9 9L4.2 4.4L8.7 5Z';

const OUTLINES: Readonly<Record<PaintKind, string>> = {
  opaque: CIRCLE,
  metallic: HEXAGON,
  wash: DROP,
  contrast: CIRCLE,
  ink: DROP,
  dry: CIRCLE,
  texture: SPLAT,
  clear: CIRCLE,
};

/** Tells the clip paths of several swatches apart. */
let nextId = 0;

/**
 * A paint as a small picture: its outline and texture tell the kind, also without seeing the color.
 * Decorative; the name and kind of the paint belong next to it.
 */
@Component({
  selector: 'app-paint-swatch',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <clipPath [attr.id]="clipId"><path [attr.d]="outline()" /></clipPath>
      @if (kind() === 'clear') {
        <path d="M8 13L13 8M11 16L16 11" data-look="line" />
        <path [attr.d]="outline()" data-look="dashed" />
      } @else if (hex() === undefined) {
        <path [attr.d]="outline()" data-look="unknown" data-testid="paint-unknown-color" />
        <path d="M9.4 9.6a2.6 2.6 0 1 1 3.9 2.3c-.9.5-1.3 1-1.3 2M12 17v.1" data-look="line" />
        <path [attr.d]="outline()" data-look="dashed" />
      } @else if (kind() === 'dry') {
        <path d="M7 4H16M3.5 8.2H20M2.5 12.4H12M15 12.4H21.5M4 16.6H20.5M8 20.6H15.5" data-look="strokes" />
      } @else {
        <path
          [attr.d]="outline()"
          [attr.data-look]="kind() === 'wash' ? 'thin' : kind() === 'contrast' ? 'light' : 'paint'"
        />
        <g [attr.clip-path]="'url(#' + clipId + ')'">
          @switch (kind()) {
            @case ('metallic') {
              <path d="M24 9V24H9Z" data-look="dark" />
              <path d="M1 17L17 1H22L1 22Z" data-look="shine" />
            }
            @case ('wash') {
              <path d="M0 14Q6 11 12 14T24 14V24H0Z" data-look="paint" />
            }
            @case ('contrast') {
              <path d="M24 0V24H0Z" data-look="deep" />
            }
            @case ('ink') {
              <path d="M7.4 14.5Q7.6 18.4 11 19.4" data-look="gloss" />
            }
            @case ('texture') {
              <g data-look="grain">
                <circle cx="9" cy="9" r="1.5" />
                <circle cx="15" cy="8" r="1.1" />
                <circle cx="14" cy="14" r="1.7" />
                <circle cx="8.5" cy="14.5" r="1.1" />
              </g>
            }
          }
        </g>
        <path [attr.d]="outline()" data-look="outline" />
      }
    </svg>
  `,
  styles: `
    path {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    [data-look~='paint'] {
      fill: var(--paint);
    }
    [data-look~='thin'] {
      fill: var(--paint);
      fill-opacity: 0.22;
    }
    [data-look~='light'] {
      fill: color-mix(in oklab, var(--paint) 55%, white);
    }
    [data-look~='deep'] {
      fill: color-mix(in oklab, var(--paint) 72%, black);
    }
    [data-look~='dark'] {
      fill: color-mix(in oklab, var(--paint) 50%, black);
    }
    [data-look~='shine'] {
      fill: color-mix(in oklab, var(--paint) 18%, white);
    }
    [data-look~='grain'] {
      fill: color-mix(in oklab, var(--paint) 45%, white);
    }
    [data-look~='strokes'] {
      stroke: var(--paint);
      stroke-width: 3.1;
    }
    [data-look~='gloss'] {
      stroke: white;
      stroke-opacity: 0.75;
      stroke-width: 1.8;
    }
    [data-look~='outline'] {
      stroke: var(--muted-foreground);
      stroke-opacity: 0.7;
      stroke-width: 0.9;
    }
    [data-look~='unknown'] {
      fill: var(--muted);
    }
    [data-look~='dashed'] {
      stroke: var(--muted-foreground);
      stroke-dasharray: 3 2;
      stroke-width: 1.4;
    }
    [data-look~='line'] {
      stroke: var(--muted-foreground);
      stroke-width: 1.6;
    }
  `,
  host: { class: 'block size-5 shrink-0', '[style.--paint]': 'hex()' },
})
export class PaintSwatch {
  readonly kind = input.required<PaintKind>();
  readonly hex = input<string>();

  protected readonly outline = computed(() => OUTLINES[this.kind()]);
  protected readonly clipId = `paint-swatch-${nextId++}`;
}
