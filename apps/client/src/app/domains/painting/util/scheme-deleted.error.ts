/** The scheme to change no longer exists, e.g. because it was deleted on another device. */
export class SchemeDeletedError extends Error {
  constructor() {
    super('This scheme does not exist any more.');
    this.name = 'SchemeDeletedError';
  }
}
