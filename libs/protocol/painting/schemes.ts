import { z } from 'zod';

/** A scheme to add, or everything about one that changes; `parseScheme` tells what it needs. */
export const schemeRequestSchema = z.object({
  name: z.string().max(100),
  areas: z
    .array(
      z.object({
        name: z.string().max(100),
        /** The id of one of the user's recipes. */
        recipeId: z.string().optional(),
      }),
    )
    .max(100)
    .readonly(),
});

export type SchemeRequest = z.infer<typeof schemeRequestSchema>;

/** A scheme as `Scheme` describes it. */
const schemeSchema = z.object({
  id: z.string(),
  name: z.string(),
  areas: z.array(z.object({ name: z.string(), recipeId: z.string().optional() })).readonly(),
});

export const schemeResponseSchema = z.object({ scheme: schemeSchema });

export type SchemeResponse = z.infer<typeof schemeResponseSchema>;

/** The signed-in user's schemes, sorted by name. */
export const schemesResponseSchema = z.object({ schemes: z.array(schemeSchema).readonly() });

export type SchemesResponse = z.infer<typeof schemesResponseSchema>;
