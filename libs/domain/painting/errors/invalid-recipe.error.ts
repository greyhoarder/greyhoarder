/** A recipe that can't be used to paint; the message says what it lacks. */
export class InvalidRecipeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidRecipeError';
  }
}
