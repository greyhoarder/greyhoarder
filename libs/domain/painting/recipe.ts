import { InvalidRecipeError } from './errors/invalid-recipe.error.js';
import type { Paint } from './paint.js';
import type { Technique } from './technique.js';

/** The parts a mix can have of each of its paints. */
export const MIN_PARTS = 1;
export const MAX_PARTS = 9;

/** A second paint mixed into a step, in whole parts. */
export interface PaintMix {
  readonly paint: Paint;
  /** Parts of the step's own paint, then parts of this one. */
  readonly ratio: readonly [number, number];
}

export interface RecipeStep {
  readonly technique: Technique;
  readonly paint: Paint;
  readonly mix?: PaintMix;
  readonly note?: string;
}

/** How one surface is painted, step by step, e.g. "Ork skin". */
export interface Recipe {
  readonly id: string;
  readonly name: string;
  readonly steps: readonly RecipeStep[];
}

/** A step as it is being written; it may still lack its paint. */
export interface StepDraft extends Omit<RecipeStep, 'paint'> {
  readonly paint?: Paint;
}

/** A recipe as it is being written. */
export interface RecipeDraft extends Omit<Recipe, 'steps'> {
  readonly steps: readonly StepDraft[];
}

/** Every paint the recipe needs, each once, in the order of its steps. */
export function paintsOf(recipe: Recipe): readonly Paint[] {
  const paints = recipe.steps.flatMap(({ paint, mix }) => (mix === undefined ? [paint] : [paint, mix.paint]));
  return [...new Map(paints.map((paint) => [paint.id, paint])).values()];
}

/** The step with this paint as it is now, wherever the step uses it. */
export function withChangedPaint<Step extends StepDraft>(step: Step, paint: Paint): Step {
  const mix = step.mix?.paint.id === paint.id ? { ...step.mix, paint } : step.mix;
  return { ...step, ...(step.paint?.id === paint.id && { paint }), ...(mix && { mix }) };
}

/**
 * The step with this paint in place of its own, or mixed into it at 1:1. A step without a paint of its own has
 * nothing to mix with, so there the paint becomes its own.
 */
export function withAddedPaint(step: StepDraft, paint: Paint, isMixing: boolean): StepDraft {
  return isMixing && step.paint !== undefined ? { ...step, mix: { paint, ratio: [1, 1] } } : { ...step, paint };
}

/** The step without this paint; one mixed into it takes its place. */
export function withoutPaint(step: StepDraft, paintId: string): StepDraft {
  const mix = step.mix?.paint.id === paintId ? undefined : step.mix;
  return step.paint?.id === paintId ? { ...step, paint: mix?.paint, mix: undefined } : { ...step, mix };
}

/** The finished recipe, its texts trimmed; it needs a name and steps with a paint each. */
export function parseRecipe(draft: RecipeDraft): Recipe {
  const name = draft.name.trim();
  if (name === '') {
    throw new InvalidRecipeError('A recipe needs a name.');
  }
  if (draft.steps.length === 0) {
    throw new InvalidRecipeError('A recipe needs at least one step.');
  }
  return { id: draft.id, name, steps: draft.steps.map((step, index) => parseStep(step, index + 1)) };
}

function parseStep(step: StepDraft, number: number): RecipeStep {
  const { technique, paint, mix } = step;
  if (paint === undefined) {
    throw new InvalidRecipeError(`Step ${number} needs a paint.`);
  }
  if (mix !== undefined && !mix.ratio.every(isPartCount)) {
    throw new InvalidRecipeError(`Step ${number} mixes ${MIN_PARTS} to ${MAX_PARTS} whole parts of each paint.`);
  }
  return { technique, paint, mix, note: textOrNone(step.note) };
}

function isPartCount(parts: number): boolean {
  return Number.isInteger(parts) && parts >= MIN_PARTS && parts <= MAX_PARTS;
}

function textOrNone(text: string | undefined): string | undefined {
  const trimmed = text?.trim();
  return trimmed === '' ? undefined : trimmed;
}
