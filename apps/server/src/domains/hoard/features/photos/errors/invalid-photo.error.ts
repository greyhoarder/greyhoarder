/** The file is no JPEG, PNG or WebP image, or larger than a photo may be. */
export class InvalidPhotoError extends Error {
  constructor() {
    super('Choose a JPEG, PNG or WebP image.');
    this.name = 'InvalidPhotoError';
  }
}
