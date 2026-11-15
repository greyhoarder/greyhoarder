import type { Photo } from '@greyhoarder/domain/hoard';

/** Where a mini's photo is; none without one. A new photo has a new address, so browsers may keep the old. */
export function miniPhotoUrl(miniId: string, photo: Photo | undefined): string | undefined {
  return photo === undefined ? undefined : `/api/hoard/minis/${encodeURIComponent(miniId)}/photo?v=${photo.id}`;
}

/** Where a box's photo is; none without one. */
export function boxPhotoUrl(boxId: string, photo: Photo | undefined): string | undefined {
  return photo === undefined ? undefined : `/api/hoard/boxes/${encodeURIComponent(boxId)}/photo?v=${photo.id}`;
}
