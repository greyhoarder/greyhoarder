/** The user already has a scheme of that name. */
export class SchemeNameTakenError extends Error {
  constructor() {
    super('You already have a scheme with this name.');
    this.name = 'SchemeNameTakenError';
  }
}
