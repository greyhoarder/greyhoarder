import { paintKinds } from '@greyhoarder/domain/catalog';
import { z } from 'zod';

const paintKindSchema = z.enum(paintKinds);

/** Searching the user's own paints and those of the catalog by text, by kind or by both. */
export const paintSearchRequestSchema = z
  .object({
    /** Words that all have to be in the name, brand, range or product code. */
    search: z.string().trim().max(100).default(''),
    kind: paintKindSchema.optional(),
  })
  .refine(({ search, kind }) => search !== '' || kind !== undefined, { error: 'Search by text or by kind.' });

export type PaintSearchRequest = z.infer<typeof paintSearchRequestSchema>;

/** A paint as `Paint` describes it; one of the user's own has no brand. */
export const paintSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: paintKindSchema,
  hex: z.string().optional(),
  brand: z.string().optional(),
  range: z.string().optional(),
  code: z.string().optional(),
});

export const paintSearchResponseSchema = z.object({
  /** The user's own paints first. */
  paints: z.array(paintSchema).readonly(),
});

export type PaintSearchResponse = z.infer<typeof paintSearchResponseSchema>;

/** An own paint to add, or everything about one that changes. */
export const ownPaintRequestSchema = z.object({
  name: z.string().max(100),
  kind: paintKindSchema,
  hex: z.string().regex(/^#[0-9a-f]{6}$/i),
});

export type OwnPaintRequest = z.infer<typeof ownPaintRequestSchema>;

/** An own paint as `OwnPaint` describes it, once it is saved. */
export const ownPaintResponseSchema = z.object({
  paint: z.object({
    id: z.string(),
    name: z.string(),
    kind: paintKindSchema,
    hex: z.string(),
  }),
});

export type OwnPaintResponse = z.infer<typeof ownPaintResponseSchema>;
