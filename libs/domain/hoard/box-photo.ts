import type { Box } from './box.js';

/**
 * Whether the box shares its photo with the other boxes of its kit: every box added from a kit does,
 * except sprues bought without their box (docs/domains/hoard.md, Photos).
 */
export function sharesKitPhoto(box: Box): boolean {
  return box.kit !== undefined && box.areSprues !== true;
}

/**
 * Those of the boxes that have the same photo as this box: the boxes of its kit, in whatever version
 * and under whatever name, or the box alone when it does not share its photo.
 */
export function boxesSharingPhoto(boxes: readonly Box[], box: Box): Box[] {
  if (!sharesKitPhoto(box)) {
    return boxes.filter(({ id }) => id === box.id);
  }

  return boxes.filter((other) => sharesKitPhoto(other) && other.kit?.id === box.kit?.id);
}
