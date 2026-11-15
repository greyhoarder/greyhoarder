import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Photo } from '@greyhoarder/domain/hoard';
import type { Connection, Model } from 'mongoose';
import { HoardPhotos } from '../../ports/hoard-photos.js';
import { BoxDbo } from './schemas/mongo-box-schema.js';
import { MiniDbo } from './schemas/mongo-mini-schema.js';

/** The photo field of a mini or box, alone, so no other change of it is overwritten. */
function photoUpdate(photo: Photo | undefined) {
  return photo === undefined
    ? { $unset: { photo: '' } }
    : { $set: { photo: { id: photo.id, type: photo.type, addedAt: photo.addedAt } } };
}

@Injectable()
export class MongoHoardPhotos extends HoardPhotos {
  constructor(
    @InjectModel(BoxDbo.name) private readonly boxes: Model<BoxDbo>,
    @InjectModel(MiniDbo.name) private readonly minis: Model<MiniDbo>,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super();
  }

  async setMiniPhoto(ownerId: string, miniId: string, photo: Photo | undefined): Promise<void> {
    await this.minis.updateOne({ _id: miniId, ownerId }, photoUpdate(photo));
  }

  async setPhotoOfBoxes(ownerId: string, boxIds: readonly string[], photo: Photo | undefined): Promise<void> {
    await this.connection.transaction(async (session) => {
      await this.boxes.updateMany({ _id: { $in: boxIds }, ownerId }, photoUpdate(photo), { session });
    });
  }
}
