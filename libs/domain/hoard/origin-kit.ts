import type { Box, BoxKitReference } from './box.js';
import type { Kit } from './kit.js';
import type { Mini } from './mini.js';

/** Whether the box was added from the kit, whichever version of it. */
export function isFromKit(box: Box, kit: Kit): boolean {
  return box.kit?.id === kit.id;
}

/** The kit a mini came from: that of its box, or else the catalog kit a mini without a box was added from. */
export function originKitOf(mini: Mini, box: Box | undefined): BoxKitReference | undefined {
  return mini.boxId === undefined ? mini.kit : box?.kit;
}
