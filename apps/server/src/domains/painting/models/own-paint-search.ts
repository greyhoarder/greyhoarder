import type { OwnPaint } from '@greyhoarder/domain/painting';

/** The user's own paints that have every word in their name or kind, by name. */
export function searchOwnPaints(ownPaints: readonly OwnPaint[], words: readonly string[]): OwnPaint[] {
  const hasWord = ({ name, kind }: OwnPaint, word: string) =>
    `${name} ${kind}`.toLowerCase().includes(word.toLowerCase());

  return ownPaints
    .filter((paint) => words.every((word) => hasWord(paint, word)))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}
