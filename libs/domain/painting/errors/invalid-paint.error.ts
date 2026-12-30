/** An own paint without a name. */
export class InvalidPaintError extends Error {
  constructor() {
    super('A paint needs a name.');
    this.name = 'InvalidPaintError';
  }
}
