import type { Paint } from './paint.js';

/** Some of the paints a search finds, the user's own first, and how many it finds in all. */
export interface PaintPage {
  readonly paints: readonly Paint[];
  readonly total: number;
}
