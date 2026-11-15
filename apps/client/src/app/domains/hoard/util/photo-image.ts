import { Injectable } from '@angular/core';
import { PHOTO_EDGE } from '@greyhoarder/domain/hoard';

const QUALITY = 0.85;

/** Makes photos smaller in the browser, so that only small files reach the server. */
@Injectable({ providedIn: 'root' })
export class PhotoImage {
  /**
   * The image at most `PHOTO_EDGE` pixels on its longer side, in its own aspect ratio and format;
   * a smaller image stays as it is.
   *
   * @throws DOMException when the file is no image a browser can read
   */
  async resize(file: Blob): Promise<Blob> {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, PHOTO_EDGE / Math.max(image.width, image.height));

    if (scale === 1) {
      image.close();

      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();

    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob === null ? reject(new Error('The image could not be made smaller.')) : resolve(blob)),
        file.type,
        QUALITY,
      ),
    );
  }
}
