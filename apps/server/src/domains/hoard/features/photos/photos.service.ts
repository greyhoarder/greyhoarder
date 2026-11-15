import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  type Box,
  boxesSharingPhoto,
  type Mini,
  type Photo,
  PHOTO_MAX_BYTES,
  type PhotoType,
} from '@greyhoarder/domain/hoard';
import { HoardPhotos } from '../../ports/hoard-photos.js';
import { HoardRepository } from '../../ports/hoard-repository.js';
import { PhotoFiles } from '../../ports/photo-files.js';
import { InvalidPhotoError } from './errors/invalid-photo.error.js';
import { NotInHoardError } from './errors/not-in-hoard.error.js';
import { PhotoOnSprueError } from './errors/photo-on-sprue.error.js';

/** A photo file and the format it is in. */
export interface PhotoImage {
  readonly image: Buffer;
  readonly type: PhotoType;
}

/** The first bytes of each format, at the offset they stand at. */
const SIGNATURES: readonly { readonly type: PhotoType; readonly parts: readonly [number, Buffer][] }[] = [
  { type: 'jpeg', parts: [[0, Buffer.from([0xff, 0xd8, 0xff])]] },
  { type: 'png', parts: [[0, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])]] },
  {
    type: 'webp',
    parts: [
      [0, Buffer.from('RIFF')],
      [8, Buffer.from('WEBP')],
    ],
  },
];

/** The format of the image by its first bytes, never by what the request claims. */
function typeOf(image: Buffer): PhotoType | undefined {
  return SIGNATURES.find(({ parts }) =>
    parts.every(([offset, bytes]) => image.subarray(offset, offset + bytes.length).equals(bytes)),
  )?.type;
}

function idsOf(boxes: readonly Box[]): string[] {
  return boxes.map(({ id }) => id);
}

/** A box of the owner's hoard and the boxes that have its photo, itself included. */
interface BoxWithSharers {
  readonly box: Box;
  readonly sharers: readonly Box[];
}

/**
 * The one photo of a mini past the sprue or of a box, which the boxes of a kit share
 * (docs/use-cases/add-photos.md).
 */
@Injectable()
export class PhotosService {
  constructor(
    private readonly hoard: HoardRepository,
    private readonly photos: HoardPhotos,
    private readonly files: PhotoFiles,
  ) {}

  /**
   * Stores the photo under a new id and deletes the one the mini had.
   *
   * @throws InvalidPhotoError when the file is no JPEG, PNG or WebP image, or too large
   * @throws NotInHoardError when the mini is not in the owner's hoard
   * @throws PhotoOnSprueError when the mini is on the sprue
   */
  async setMiniPhoto(ownerId: string, miniId: string, image: Buffer): Promise<Mini> {
    const type = this.checked(image);
    const mini = await this.miniOf(ownerId, miniId);

    if (mini.status === 'sprue') {
      throw new PhotoOnSprueError();
    }

    const photo = await this.replace(ownerId, mini.photo, image, type, (next) =>
      this.photos.setMiniPhoto(ownerId, miniId, next),
    );

    return { ...mini, photo };
  }

  /** @throws NotInHoardError when the mini is not in the owner's hoard */
  async removeMiniPhoto(ownerId: string, miniId: string): Promise<Mini> {
    const { photo, ...mini } = await this.miniOf(ownerId, miniId);
    await this.photos.setMiniPhoto(ownerId, miniId, undefined);
    await this.removeFile(ownerId, photo);

    return mini;
  }

  /** `undefined` without a photo, or for a mini that is not in the owner's hoard. */
  async miniPhoto(ownerId: string, miniId: string): Promise<PhotoImage | undefined> {
    const [mini] = await this.hoard.findMinisByIds(ownerId, [miniId]);

    return this.read(ownerId, mini?.photo);
  }

  /**
   * Stores the photo under a new id for the box and the boxes of its kit, and deletes the one they had.
   *
   * @throws InvalidPhotoError when the file is no JPEG, PNG or WebP image, or too large
   * @throws NotInHoardError when the box is not in the owner's hoard
   */
  async setBoxPhoto(ownerId: string, boxId: string, image: Buffer): Promise<Box> {
    const type = this.checked(image);
    const { box, sharers } = await this.boxOf(ownerId, boxId);

    const photo = await this.replace(ownerId, box.photo, image, type, (next) =>
      this.photos.setPhotoOfBoxes(ownerId, idsOf(sharers), next),
    );

    return { ...box, photo };
  }

  /**
   * Removes the photo of the box and the boxes of its kit.
   *
   * @throws NotInHoardError when the box is not in the owner's hoard
   */
  async removeBoxPhoto(ownerId: string, boxId: string): Promise<Box> {
    const found = await this.boxOf(ownerId, boxId);
    const { photo, ...box } = found.box;
    await this.photos.setPhotoOfBoxes(ownerId, idsOf(found.sharers), undefined);
    await this.removeFile(ownerId, photo);

    return box;
  }

  /** `undefined` without a photo, or for a box that is not in the owner's hoard. */
  async boxPhoto(ownerId: string, boxId: string): Promise<PhotoImage | undefined> {
    const box = (await this.hoard.findBoxes(ownerId)).find(({ id }) => id === boxId);

    return this.read(ownerId, box?.photo);
  }

  private checked(image: Buffer): PhotoType {
    const type = image.length > PHOTO_MAX_BYTES ? undefined : typeOf(image);

    if (type === undefined) {
      throw new InvalidPhotoError();
    }

    return type;
  }

  /** Saves the new file first and deletes it again when it can't be recorded, so the old photo stays. */
  private async replace(
    ownerId: string,
    old: Photo | undefined,
    image: Buffer,
    type: PhotoType,
    record: (photo: Photo) => Promise<void>,
  ): Promise<Photo> {
    const photo: Photo = { id: randomUUID(), type, addedAt: new Date().toISOString() };
    await this.files.save(ownerId, photo, image);

    try {
      await record(photo);
    } catch (error) {
      await this.files.remove(ownerId, [photo]);
      throw error;
    }

    await this.removeFile(ownerId, old);

    return photo;
  }

  private async read(ownerId: string, photo: Photo | undefined): Promise<PhotoImage | undefined> {
    if (photo === undefined) {
      return undefined;
    }

    const image = await this.files.read(ownerId, photo);

    return image === undefined ? undefined : { image, type: photo.type };
  }

  private async removeFile(ownerId: string, photo: Photo | undefined): Promise<void> {
    if (photo !== undefined) {
      await this.files.remove(ownerId, [photo]);
    }
  }

  private async miniOf(ownerId: string, miniId: string): Promise<Mini> {
    const [mini] = await this.hoard.findMinisByIds(ownerId, [miniId]);

    if (mini === undefined) {
      throw new NotInHoardError();
    }

    return mini;
  }

  private async boxOf(ownerId: string, boxId: string): Promise<BoxWithSharers> {
    const boxes = await this.hoard.findBoxes(ownerId);
    const box = boxes.find(({ id }) => id === boxId);

    if (box === undefined) {
      throw new NotInHoardError();
    }

    return { box, sharers: boxesSharingPhoto(boxes, box) };
  }
}
