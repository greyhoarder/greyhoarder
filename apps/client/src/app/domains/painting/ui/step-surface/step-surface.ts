import { Component, computed, input } from '@angular/core';
import type { StepDraft } from '@greyhoarder/domain/painting';
import { stepColor } from '../../util/step-color';

/** Where the bristles of a drybrush catch: x and length of each stroke, on the two raised plates. */
const BRISTLES = [2, 9, 14, 22, 27, 33, 66, 71, 79, 84, 92].map((x, index) => ({
  path: `M${x} ${17 - (index % 2)}h${3 + (index % 3)}`,
}));

/** Where a sponge leaves its dabs: around the edges and into the recess. */
const DABS = [
  [6, 17],
  [13, 18],
  [29, 17],
  [33, 19],
  [38, 28],
  [41, 36],
  [46, 40],
  [55, 40],
  [60, 33],
  [67, 18],
  [74, 17],
  [90, 18],
].map(([x, y], index) => ({ x, y, radius: 1.3 + (index % 3) * 0.6 }));

/** Tells the gradients of several surfaces apart. */
let nextId = 0;

/**
 * The cross-section of a surface, two raised plates with a recess between them, after the given
 * steps: shows where each technique puts its paint. Decorative.
 */
@Component({
  selector: 'app-step-surface',
  template: `
    <svg viewBox="0 6 100 46" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient [attr.id]="fadeId" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
        <stop offset="0" stop-color="white" stop-opacity="0" />
        <stop offset="0.35" stop-color="white" />
        <stop offset="0.65" stop-color="white" />
        <stop offset="1" stop-color="white" stop-opacity="0" />
      </linearGradient>
      <mask [attr.id]="fadeId + '-mask'" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="60">
        <rect width="100" height="60" [attr.fill]="'url(#' + fadeId + ')'" />
      </mask>
      <path d="M0 20H36L41 42H59L64 20H100V60H0Z" data-look="plastic" />
      @for (coat of coats(); track $index) {
        <g [style.--paint]="coat.color">
          @switch (coat.technique) {
            @case ('basecoat') {
              <path d="M0 20H36L41 42H59L64 20H100" data-look="coat" />
            }
            @case ('contrast-coat') {
              <path d="M0 20H36L41 42H59L64 20H100" data-look="coat light" />
              <path d="M35 20L41 42H59L65 20" data-look="coat deep" />
            }
            @case ('wash') {
              <path d="M0 20H36L41 42H59L64 20H100" data-look="coat film" />
              <path d="M38.5 33L41 42H59L61.5 33Q50 38 38.5 33Z" data-look="pool" />
            }
            @case ('layer') {
              <path d="M0 19H31M69 19H100" data-look="layer" />
            }
            @case ('blend') {
              <path d="M0 18.5H36M64 18.5H100" data-look="layer" [attr.mask]="'url(#' + fadeId + '-mask)'" />
            }
            @case ('glaze') {
              <path d="M0 18H36M64 18H100" data-look="coat glaze" />
            }
            @case ('drybrush') {
              @for (bristle of bristles; track $index) {
                <path [attr.d]="bristle.path" data-look="bristle" />
              }
            }
            @case ('edge-highlight') {
              <path d="M31 17H36.5L38 24M69 17H63.5L62 24" data-look="edge" />
            }
            @case ('sponge') {
              @for (dab of dabs; track $index) {
                <circle [attr.cx]="dab.x" [attr.cy]="dab.y" [attr.r]="dab.radius" data-look="dab" />
              }
            }
          }
        </g>
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    path {
      fill: none;
      stroke: var(--paint);
      stroke-linejoin: round;
    }
    [data-look~='plastic'] {
      fill: color-mix(in oklab, var(--muted-foreground) 45%, var(--card));
      stroke: none;
    }
    [data-look~='coat'] {
      stroke-width: 7;
    }
    [data-look~='light'] {
      stroke: color-mix(in oklab, var(--paint) 60%, white);
    }
    [data-look~='deep'] {
      stroke: color-mix(in oklab, var(--paint) 72%, black);
    }
    [data-look~='film'] {
      opacity: 0.28;
    }
    [data-look~='glaze'] {
      opacity: 0.45;
    }
    [data-look~='pool'] {
      fill: var(--paint);
      stroke-width: 3;
    }
    [data-look~='layer'] {
      stroke-width: 5;
    }
    [data-look~='bristle'] {
      stroke-width: 2;
    }
    [data-look~='edge'] {
      stroke-linecap: round;
      stroke-width: 3;
    }
    [data-look~='dab'] {
      fill: var(--paint);
    }
  `,
  host: { class: 'block overflow-hidden bg-background' },
})
export class StepSurface {
  /** Painted in this order; the last one lies on top. */
  readonly steps = input.required<readonly StepDraft[]>();

  protected readonly bristles = BRISTLES;
  protected readonly dabs = DABS;
  protected readonly fadeId = `step-surface-${nextId++}`;
  protected readonly coats = computed(() =>
    this.steps().map((step) => ({ technique: step.technique, color: stepColor(step) ?? 'var(--muted-foreground)' })),
  );
}
