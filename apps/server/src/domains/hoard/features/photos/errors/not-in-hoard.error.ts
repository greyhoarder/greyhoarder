/** The mini or box is not in the user's hoard, also when it is another user's. */
export class NotInHoardError extends Error {
  constructor() {
    super('This is not in your hoard.');
    this.name = 'NotInHoardError';
  }
}
