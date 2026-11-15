import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import type { Photo } from '@greyhoarder/domain/hoard';
import { AppConfig } from '../../../config/app-config.js';
import { PhotoFiles } from '../ports/photo-files.js';

/** One directory per owner in the photos directory; names come from the server, never from a request. */
@Injectable()
export class FilePhotoFiles extends PhotoFiles {
  constructor(private readonly config: AppConfig) {
    super();
  }

  async save(ownerId: string, photo: Photo, image: Buffer): Promise<void> {
    await mkdir(this.directoryOf(ownerId), { recursive: true });
    await writeFile(this.pathOf(ownerId, photo), image);
  }

  async read(ownerId: string, photo: Photo): Promise<Buffer | undefined> {
    try {
      return await readFile(this.pathOf(ownerId, photo));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return undefined;
      }

      throw error;
    }
  }

  async remove(ownerId: string, photos: readonly Photo[]): Promise<void> {
    await Promise.all(photos.map((photo) => rm(this.pathOf(ownerId, photo), { force: true })));
  }

  async removeAll(ownerId: string): Promise<void> {
    await rm(this.directoryOf(ownerId), { recursive: true, force: true });
  }

  private directoryOf(ownerId: string): string {
    return join(this.config.photosDirectory, ownerId);
  }

  private pathOf(ownerId: string, photo: Photo): string {
    return join(this.directoryOf(ownerId), `${photo.id}.${photo.type}`);
  }
}
