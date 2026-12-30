/** The user has no own paint with this id, also when it is another user's or one of the catalog. */
export class UnknownPaintError extends Error {
  constructor() {
    super('You have no paint of your own with this id.');
    this.name = 'UnknownPaintError';
  }
}
