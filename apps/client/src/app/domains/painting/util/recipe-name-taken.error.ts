/** The user already has a recipe of that name. */
export class RecipeNameTakenError extends Error {
  constructor() {
    super('You already have a recipe with this name.');
    this.name = 'RecipeNameTakenError';
  }
}
