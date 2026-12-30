import { type Paint, paintsOf, type Recipe, type Scheme, type SchemeArea } from '@greyhoarder/domain/painting';

/** An area with its recipe as it is now. */
export interface AreaWithRecipe extends Pick<SchemeArea, 'name'> {
  /** Undefined while the user has not decided how to paint it. */
  readonly recipe?: Recipe;
}

/** A scheme to show, its areas with their recipes. */
export interface SchemeWithRecipes extends Omit<Scheme, 'areas'> {
  readonly areas: readonly AreaWithRecipe[];
}

/** The scheme with its recipes; an area whose recipe the user no longer has is without one. */
export function withRecipes(scheme: Scheme, recipes: readonly Recipe[]): SchemeWithRecipes {
  return {
    ...scheme,
    areas: scheme.areas.map(({ name, recipeId }) => ({
      name,
      recipe: recipes.find((recipe) => recipe.id === recipeId),
    })),
  };
}

/** Every paint the recipes of the scheme need, each once, in the order of its areas. */
export function paintsOfScheme(scheme: SchemeWithRecipes): readonly Paint[] {
  const paints = scheme.areas.flatMap((area) => (area.recipe ? paintsOf(area.recipe) : []));

  return [...new Map(paints.map((paint) => [paint.id, paint])).values()];
}
