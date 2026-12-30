import type { PaintKind } from '../catalog/index.js';
import { InvalidPaintError } from './errors/invalid-paint.error.js';

/** A paint the user added because the catalog does not have it. */
export interface OwnPaint {
  /** A UUID, so it never collides with a catalog paint's `<manufacturer>/<range>/<paint>`. */
  readonly id: string;
  readonly name: string;
  readonly kind: PaintKind;
  /** Its color as `#RRGGBB`. */
  readonly hex: string;
}

/** The own paint with its name trimmed; it needs one. */
export function parseOwnPaint(paint: OwnPaint): OwnPaint {
  const name = paint.name.trim();
  if (name === '') {
    throw new InvalidPaintError();
  }
  return { ...paint, name };
}
