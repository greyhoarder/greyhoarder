import type { CatalogPaint } from '@greyhoarder/domain/catalog';

/** Read-only access to the latest catalog paints, without side effects (CQS); never add a writing method here. */
export abstract class CatalogPaintQueries {
  /** The latest version of every paint that is not removed. */
  abstract findPaints(): Promise<CatalogPaint[]>;
}
