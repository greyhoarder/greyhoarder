import type { CatalogPaint } from '@greyhoarder/domain/catalog';

/** Some of the paints a search finds in the catalog, by brand, range and name, and how many it finds in all. */
export interface CatalogPaintPage {
  readonly paints: readonly CatalogPaint[];
  readonly total: number;
}
