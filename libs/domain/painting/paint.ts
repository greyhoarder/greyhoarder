import type { PaintKind } from '../catalog/index.js';

/** A paint to paint with: one of the catalog or one of the user's own. */
export interface Paint {
  readonly id: string;
  readonly name: string;
  readonly kind: PaintKind;
  /** Its approximate color as `#RRGGBB`; missing when it is not known. */
  readonly hex?: string;
  /** Only paints of the catalog have a brand, a range and a product code. */
  readonly brand?: string;
  readonly range?: string;
  readonly code?: string;
}
