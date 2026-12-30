/** The user has no recipe with this id, also when it is another user's. */
export class UnknownRecipeError extends Error {
  constructor() {
    super('This recipe does not exist.');
    this.name = 'UnknownRecipeError';
  }
}
