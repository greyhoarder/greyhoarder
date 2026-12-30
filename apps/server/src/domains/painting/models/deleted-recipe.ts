import type { Scheme } from '@greyhoarder/domain/painting';

/** The schemes that use the recipe, each with its areas but without this recipe; the others are left out. */
export function schemesWithoutRecipe(schemes: readonly Scheme[], recipeId: string): Scheme[] {
  return schemes
    .filter((scheme) => scheme.areas.some((area) => area.recipeId === recipeId))
    .map((scheme) => ({
      ...scheme,
      areas: scheme.areas.map((area) => (area.recipeId === recipeId ? { name: area.name } : area)),
    }));
}
