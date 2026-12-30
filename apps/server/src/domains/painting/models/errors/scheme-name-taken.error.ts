/** The user already has a scheme of that name, ignoring case. */
export class SchemeNameTakenError extends Error {
  constructor() {
    super('You already have a scheme of that name.');
    this.name = 'SchemeNameTakenError';
  }
}
