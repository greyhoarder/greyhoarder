import type { CatalogPaint, PaintKind } from '@greyhoarder/domain/catalog';
import type { OwnPaint, Paint } from '@greyhoarder/domain/painting';

/** Enough to choose a paint; a narrower search finds the rest. */
const SEARCH_LIMIT = 50;

/** What to look for; without a kind, paints of every kind. */
export interface PaintSearch {
  readonly text: string;
  readonly kind?: PaintKind;
}

/** The paints that match the search, the user's own first, each group sorted by name. */
export function searchPaints(
  ownPaints: readonly OwnPaint[],
  catalogPaints: readonly CatalogPaint[],
  search: PaintSearch,
): Paint[] {
  const words = search.text.toLowerCase().split(/\s+/);

  const find = (paints: readonly Paint[]) =>
    paints
      .filter((paint) => search.kind === undefined || paint.kind === search.kind)
      .filter((paint) => hasEveryWord(paint, words))
      .sort(byNameBrandAndRange);

  return [...find(ownPaints), ...find(catalogPaints)].slice(0, SEARCH_LIMIT);
}

function hasEveryWord({ name, brand, range, code }: Paint, words: readonly string[]): boolean {
  const text = [name, brand, range, code].join(' ').toLowerCase();

  return words.every((word) => text.includes(word));
}

function byNameBrandAndRange(a: Paint, b: Paint): number {
  return (
    a.name.localeCompare(b.name) ||
    (a.brand ?? '').localeCompare(b.brand ?? '') ||
    (a.range ?? '').localeCompare(b.range ?? '')
  );
}
