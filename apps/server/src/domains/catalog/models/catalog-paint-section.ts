/** Which of the paints a search finds are wanted: as many as the limit after skipping the offset. */
export interface CatalogPaintSection {
  readonly offset: number;
  readonly limit: number;
}
