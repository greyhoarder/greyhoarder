import { type Paint, type Recipe, withChangedPaint } from '@greyhoarder/domain/painting';

/** The recipes that use the paint, each with the paint as it is now; the others are left out. */
export function recipesWithChangedPaint(recipes: readonly Recipe[], paint: Paint): Recipe[] {
  return recipes
    .filter((recipe) => recipe.steps.some((step) => step.paint.id === paint.id || step.mix?.paint.id === paint.id))
    .map((recipe) => ({ ...recipe, steps: recipe.steps.map((step) => withChangedPaint(step, paint)) }));
}
