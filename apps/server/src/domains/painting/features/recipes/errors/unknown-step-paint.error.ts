/** A paint of a step is neither in the catalog nor one of the user's own, and none of their recipes uses it. */
export class UnknownStepPaintError extends Error {
  constructor() {
    super('Not every paint is in the catalog or one of your own.');
    this.name = 'UnknownStepPaintError';
  }
}
