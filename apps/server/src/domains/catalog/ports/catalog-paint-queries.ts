import type { CatalogPaint } from '@greyhoarder/domain/catalog';
import type { CatalogPaintPage } from '../models/catalog-paint-page.js';
import type { CatalogPaintSection } from '../models/catalog-paint-section.js';

/** Read-only access to the latest catalog paints, without side effects (CQS); never add a writing method here. */
export abstract class CatalogPaintQueries {
  /** The latest version of the paints with these ids that are not removed. */
  abstract findPaints(ids: readonly string[]): Promise<CatalogPaint[]>;

  /**
   * The latest paints that are not removed and have every word in their name, brand,
   * range, kind or product code, ignoring case; at least one word. Sorted by brand, range and name.
   */
  abstract searchPaints(words: readonly string[], section: CatalogPaintSection): Promise<CatalogPaintPage>;
}
