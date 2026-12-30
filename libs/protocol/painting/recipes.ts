import { techniques } from '@greyhoarder/domain/painting';
import { z } from 'zod';
import { paintSchema } from './paints.js';

const techniqueSchema = z.enum(techniques);

/** Parts of the step's own paint, then parts of the one mixed in. */
const ratioSchema = z.tuple([z.number(), z.number()]).readonly();

/** A recipe to add, or everything about one that changes; `parseRecipe` tells what it needs. */
export const recipeRequestSchema = z.object({
  name: z.string().max(100),
  steps: z
    .array(
      z.object({
        technique: techniqueSchema,
        /** The id of a paint the search found. */
        paintId: z.string().optional(),
        mix: z.object({ paintId: z.string(), ratio: ratioSchema }).optional(),
        place: z.string().max(200).optional(),
        note: z.string().max(1000).optional(),
      }),
    )
    .max(100)
    .readonly(),
});

export type RecipeRequest = z.infer<typeof recipeRequestSchema>;

/** A recipe as `Recipe` describes it. */
const recipeSchema = z.object({
  id: z.string(),
  name: z.string(),
  steps: z
    .array(
      z.object({
        technique: techniqueSchema,
        paint: paintSchema,
        mix: z.object({ paint: paintSchema, ratio: ratioSchema }).optional(),
        place: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .readonly(),
});

export const recipeResponseSchema = z.object({ recipe: recipeSchema });

export type RecipeResponse = z.infer<typeof recipeResponseSchema>;

/** The signed-in user's recipes, sorted by name. */
export const recipesResponseSchema = z.object({ recipes: z.array(recipeSchema).readonly() });

export type RecipesResponse = z.infer<typeof recipesResponseSchema>;
