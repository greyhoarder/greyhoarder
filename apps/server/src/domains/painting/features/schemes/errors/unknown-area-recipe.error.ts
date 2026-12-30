/** An area has a recipe that is not one of the user's. */
export class UnknownAreaRecipeError extends Error {
  constructor() {
    super('Not every recipe is one of your own.');
    this.name = 'UnknownAreaRecipeError';
  }
}
