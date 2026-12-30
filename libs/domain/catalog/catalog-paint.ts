/** What a paint is like on the mini, as far as painting with it is concerned. */
export const paintKinds = ['opaque', 'metallic', 'wash', 'contrast', 'ink', 'dry', 'texture', 'clear'] as const;

export type PaintKind = (typeof paintKinds)[number];

/** A paint of the catalog. */
export interface CatalogPaint {
  /** `<manufacturer>/<range>/<paint>`, e.g. "games-workshop/base/abaddon-black". */
  readonly id: string;
  readonly name: string;
  /** The brand on the pot, e.g. "Citadel". */
  readonly brand: string;
  /** The name of its range, e.g. "Base". */
  readonly range: string;
  readonly kind: PaintKind;
  /** Its approximate color as `#RRGGBB`; left out for clear paints and when it is not known. */
  readonly hex?: string;
  /** The manufacturer's product code, e.g. "72.090". */
  readonly code?: string;
}
