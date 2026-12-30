/** The recipe to change no longer exists, e.g. because it was deleted on another device. */
export class RecipeDeletedError extends Error {
  constructor() {
    super('This recipe does not exist any more.');
    this.name = 'RecipeDeletedError';
  }
}
