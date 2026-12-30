import { InvalidSchemeError } from './errors/invalid-scheme.error.js';
import { nameKey } from './unique-name.js';

/** One area of a mini, e.g. "Skin", and the recipe it is painted with. */
export interface SchemeArea {
  readonly name: string;
  /** A recipe of the user; missing while they have not decided how to paint the area. */
  readonly recipeId?: string;
}

/** How a whole mini is painted, area by area, e.g. "Goffs". */
export interface Scheme {
  readonly id: string;
  readonly name: string;
  readonly areas: readonly SchemeArea[];
}

/** The areas whose name an earlier area of the same scheme already has. */
export function repeatedAreas<Area extends Pick<SchemeArea, 'name'>>(areas: readonly Area[]): readonly Area[] {
  const keys = areas.map(({ name }) => nameKey(name));
  return areas.filter((_, index) => keys.indexOf(keys[index]!) < index);
}

/** The scheme with its names trimmed; it needs a name and areas with a name of their own each. */
export function parseScheme(scheme: Scheme): Scheme {
  const name = scheme.name.trim();
  if (name === '') {
    throw new InvalidSchemeError('A scheme needs a name.');
  }
  if (scheme.areas.length === 0) {
    throw new InvalidSchemeError('A scheme needs at least one area.');
  }
  const areas = scheme.areas.map((area) => ({ ...area, name: area.name.trim() }));
  if (areas.some((area) => area.name === '')) {
    throw new InvalidSchemeError('Every area needs a name.');
  }
  const [repeated] = repeatedAreas(areas);
  if (repeated !== undefined) {
    throw new InvalidSchemeError(`The area "${repeated.name}" is there twice.`);
  }
  return { id: scheme.id, name, areas };
}
