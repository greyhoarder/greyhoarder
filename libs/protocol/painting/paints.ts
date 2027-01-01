import { paintKinds } from '@greyhoarder/domain/catalog';
import { z } from 'zod';

const paintKindSchema = z.enum(paintKinds);

/** Searching the user's own paints and those of the catalog. */
export const paintSearchRequestSchema = z.object({
  /** Words that all have to be in the name, brand, range, kind or product code. */
  search: z.string().trim().max(100).default(''),
  /** How many of the found paints come before the first one of the answer. */
  offset: z.coerce.number<string | number>().int().nonnegative().default(0),
});

export type PaintSearchRequest = z.input<typeof paintSearchRequestSchema>;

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

/** One page of the paints found, as `PaintPage` describes it. */
export const paintSearchResponseSchema = z.object({
  paints: z.array(paintSchema).readonly(),
  total: z.number(),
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
