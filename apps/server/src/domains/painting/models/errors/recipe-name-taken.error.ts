/** The user already has a recipe of that name, ignoring case. */
export class RecipeNameTakenError extends Error {
  constructor() {
    super('You already have a recipe of that name.');
    this.name = 'RecipeNameTakenError';
  }
}
