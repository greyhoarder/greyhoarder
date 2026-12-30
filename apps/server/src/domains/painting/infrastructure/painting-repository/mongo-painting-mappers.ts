import {
  nameKey,
  type OwnPaint,
  type Paint,
  type Recipe,
  type RecipeStep,
  type Scheme,
} from '@greyhoarder/domain/painting';
import type { OwnPaintDbo } from './schemas/mongo-own-paint-schema.js';
import type { RecipeDbo, RecipePaintDbo, RecipeStepDbo } from './schemas/mongo-recipe-schema.js';
import type { SchemeDbo } from './schemas/mongo-scheme-schema.js';

/** Copies only the fields of `OwnPaint`, so the owner, `__v` and timestamps never leave the adapter. */
export function toOwnPaint(stored: OwnPaintDbo): OwnPaint {
  return { id: stored._id, name: stored.name, kind: stored.kind, hex: stored.hex };
}

/** Copies only the fields of `Recipe`. */
export function toRecipe(stored: RecipeDbo): Recipe {
  return { id: stored._id, name: stored.name, steps: stored.steps.map(toStep) };
}

export function toRecipeDbo(ownerId: string, { id, name, steps }: Recipe): RecipeDbo {
  return { _id: id, ownerId, name, nameKey: nameKey(name), steps: steps.map(toStepDbo) };
}

/** Copies only the fields of `Scheme`. */
export function toScheme(stored: SchemeDbo): Scheme {
  return { id: stored._id, name: stored.name, areas: stored.areas.map(({ name, recipeId }) => ({ name, recipeId })) };
}

export function toSchemeDbo(ownerId: string, { id, name, areas }: Scheme): SchemeDbo {
  return { _id: id, ownerId, name, nameKey: nameKey(name), areas: areas.map((area) => ({ ...area })) };
}

function toStep({ technique, paint, mix, place, note }: RecipeStepDbo): RecipeStep {
  return {
    technique,
    paint: toPaint(paint),
    mix: mix && { paint: toPaint(mix.paint), ratio: [mix.stepParts, mix.mixParts] },
    place,
    note,
  };
}

function toStepDbo({ technique, paint, mix, place, note }: RecipeStep): RecipeStepDbo {
  return {
    technique,
    paint: toPaintDbo(paint),
    mix: mix && { paint: toPaintDbo(mix.paint), stepParts: mix.ratio[0], mixParts: mix.ratio[1] },
    place,
    note,
  };
}

function toPaint({ paintId, name, kind, hex, brand, range, code }: RecipePaintDbo): Paint {
  return { id: paintId, name, kind, hex, brand, range, code };
}

function toPaintDbo({ id, name, kind, hex, brand, range, code }: Paint): RecipePaintDbo {
  return { paintId: id, name, kind, hex, brand, range, code };
}
