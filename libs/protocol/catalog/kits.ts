import { z } from 'zod';

const kitReleaseSchema = z.object({
  year: z.number().int().optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
});

const kitSlotSchema = z.object({
  count: z.number().int(),
  buildsAs: z.array(z.string()).readonly(),
  parts: z.array(z.string()).readonly(),
  factionIds: z.array(z.string()).readonly(),
});

const kitVariantSchema = z.object({
  name: z.string(),
  slots: z.array(kitSlotSchema).readonly(),
});

const containedKitSchema = z.object({
  kitId: z.string(),
  count: z.number().int(),
});

/** A catalog kit as `CatalogKit` describes it, with the version a box added from it records. */
const catalogKitSchema = z.object({
  version: z.number().int(),
  id: z.string(),
  manufacturer: z.string(),
  name: z.string(),
  factionIds: z.array(z.string()).readonly(),
  releases: z.array(kitReleaseSchema).readonly(),
  minis: z.number().int(),
  isDraft: z.boolean(),
  supersedesId: z.string().optional(),
  contains: z.array(containedKitSchema).readonly(),
  variants: z.array(kitVariantSchema).readonly(),
});

/** Searching the catalog by name, product code, barcode or a name its slots, or those of the kits in it, can be built as. */
export const kitSearchRequestSchema = z.object({
  search: z.string().trim().min(1).max(100),
});

export type KitSearchRequest = z.infer<typeof kitSearchRequestSchema>;

/** One version of a kit, e.g. the one a box was added from; answered like a search. */
export const kitVersionRequestSchema = z.object({
  id: z.string().min(1),
  version: z.coerce.number().int().positive(),
});

export type KitVersionRequest = z.infer<typeof kitVersionRequestSchema>;

/** Either a search or one version of a kit. */
export const kitsRequestSchema = z.union([kitSearchRequestSchema, kitVersionRequestSchema]);

export type KitsRequest = z.infer<typeof kitsRequestSchema>;

export const kitSearchResponseSchema = z.object({
  kits: z.array(catalogKitSchema).readonly(),
  /** Every kit the found kits contain, also within contained bundles. */
  containedKits: z.array(catalogKitSchema).readonly(),
  /** The names of the factions and whole game systems the kits and their slots are listed for, by id. */
  factionNames: z.record(z.string(), z.string()),
  /** Whether more match than are returned; a more exact search finds them. */
  hasMore: z.boolean(),
});

export type KitSearchResponse = z.infer<typeof kitSearchResponseSchema>;
