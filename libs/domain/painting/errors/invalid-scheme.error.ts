/** A scheme that says too little or the same area twice; the message says what is wrong. */
export class InvalidSchemeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSchemeError';
  }
}
