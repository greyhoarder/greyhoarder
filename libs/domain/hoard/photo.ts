/** The formats a photo can have; it keeps the one it was chosen in. */
export const photoTypes = ['jpeg', 'png', 'webp'] as const;

export type PhotoType = (typeof photoTypes)[number];

/** A photo is made this many pixels on its longer side before it is stored. */
export const PHOTO_EDGE = 1600;

/** The largest photo the server takes; a PNG of 1600 px may need most of it. */
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/** The one photo of a mini past the sprue or of a box (docs/use-cases/add-photos.md). */
export interface Photo {
  /** A new photo has a new id, so its address changes with it. */
  readonly id: string;
  readonly type: PhotoType;
  /** ISO date and time; a group of minis shows the photo added last. */
  readonly addedAt: string;
}
