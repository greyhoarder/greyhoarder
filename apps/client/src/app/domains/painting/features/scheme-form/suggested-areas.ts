import { nameKey, type Scheme } from '@greyhoarder/domain/painting';

/** Offered first, because most minis have them. */
const COMMON_AREAS = ['Skin', 'Armour', 'Metal', 'Cloth', 'Leather', 'Base'];
/** More would push the form down; any other name can be typed. */
const MAX_SUGGESTED = 12;

/** Names for another area: common ones, then those the other schemes have most often, without the taken ones. */
export function suggestedAreas(otherSchemes: readonly Scheme[], takenNames: readonly string[]): string[] {
  const taken = new Set(takenNames.map(nameKey));
  const common = new Set(COMMON_AREAS.map(nameKey));
  const used = namesByUse(otherSchemes).filter((name) => !common.has(nameKey(name)));

  return [...COMMON_AREAS, ...used].filter((name) => !taken.has(nameKey(name))).slice(0, MAX_SUGGESTED);
}

/** The names of the areas, each once, the most frequent first. */
function namesByUse(schemes: readonly Scheme[]): string[] {
  const usesByKey = new Map<string, { readonly name: string; readonly count: number }>();

  for (const { name } of schemes.flatMap((scheme) => scheme.areas)) {
    const uses = usesByKey.get(nameKey(name)) ?? { name, count: 0 };
    usesByKey.set(nameKey(name), { ...uses, count: uses.count + 1 });
  }

  return [...usesByKey.values()].sort((a, b) => b.count - a.count).map(({ name }) => name);
}
