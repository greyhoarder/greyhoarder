import type { Photo } from '@greyhoarder/domain/hoard';

/** The photo files of each user's minis and boxes, one per photo, kept apart per owner. */
export abstract class PhotoFiles {
  abstract save(ownerId: string, photo: Photo, image: Buffer): Promise<void>;

  /** `undefined` when there is no such file. */
  abstract read(ownerId: string, photo: Photo): Promise<Buffer | undefined>;

  /** Removing a file that is not there does nothing. */
  abstract remove(ownerId: string, photos: readonly Photo[]): Promise<void>;

  /** Every photo of the owner, e.g. when the account is deleted. */
  abstract removeAll(ownerId: string): Promise<void>;
}
