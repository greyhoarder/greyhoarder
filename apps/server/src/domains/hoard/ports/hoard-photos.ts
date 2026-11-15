import type { Photo } from '@greyhoarder/domain/hoard';

/**
 * Stores which photo a mini or a box has, and only that, so a change of a mini made meanwhile never
 * takes its photo away; scoped to one owner (ADR-0010).
 */
export abstract class HoardPhotos {
  /** `undefined` removes the photo. */
  abstract setMiniPhoto(ownerId: string, miniId: string, photo: Photo | undefined): Promise<void>;

  /** The one photo these boxes share, all or nothing; `undefined` removes it. */
  abstract setPhotoOfBoxes(ownerId: string, boxIds: readonly string[], photo: Photo | undefined): Promise<void>;
}
