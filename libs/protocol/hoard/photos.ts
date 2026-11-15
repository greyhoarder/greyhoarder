import { z } from 'zod';
import { boxSchema } from './boxes.js';
import { miniSchema } from './minis.js';

/**
 * The mini after its photo changed. The photo itself is sent as the request's body, as it is,
 * with its image type as `Content-Type`.
 */
export const miniPhotoResponseSchema = z.object({
  mini: miniSchema,
});

export type MiniPhotoResponse = z.infer<typeof miniPhotoResponseSchema>;

/** The box after its photo changed; the photo is sent as for a mini. */
export const boxPhotoResponseSchema = z.object({
  box: boxSchema,
});

export type BoxPhotoResponse = z.infer<typeof boxPhotoResponseSchema>;
