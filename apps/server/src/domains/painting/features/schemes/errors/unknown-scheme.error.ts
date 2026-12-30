/** The user has no scheme with this id, also when it is another user's. */
export class UnknownSchemeError extends Error {
  constructor() {
    super('This scheme does not exist.');
    this.name = 'UnknownSchemeError';
  }
}
