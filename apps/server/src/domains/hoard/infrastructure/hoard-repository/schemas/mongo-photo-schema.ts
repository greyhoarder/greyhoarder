import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type PhotoType, photoTypes } from '@greyhoarder/domain/hoard';

/** Stored form of a `Photo`; the file itself lies beside the database. */
@Schema({ _id: false })
export class PhotoDbo {
  @Prop({ type: String, required: true })
  id: string;

  @Prop({ type: String, required: true, enum: [...photoTypes] })
  type: PhotoType;

  /** ISO date and time. */
  @Prop({ type: String, required: true })
  addedAt: string;
}

export const PhotoSchema = SchemaFactory.createForClass(PhotoDbo);
