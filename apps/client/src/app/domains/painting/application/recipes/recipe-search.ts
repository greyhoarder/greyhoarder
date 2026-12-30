import { paintsOf, type Recipe } from '@greyhoarder/domain/painting';

/** The recipes that have the text in their name or in that of one of their paints, ignoring case; sorted by name. */
export function findRecipes(recipes: readonly Recipe[], text: string): Recipe[] {
  const searched = text.trim().toLowerCase();

  return recipes
    .filter((recipe) => [recipe, ...paintsOf(recipe)].some(({ name }) => name.toLowerCase().includes(searched)))
    .sort((a, b) => a.name.localeCompare(b.name));
}
