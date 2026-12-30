import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';

/** Stored form of an `OwnPaint`; its `_id` is the paint's `id`. */
@Schema({ collection: 'ownPaints', timestamps: true })
export class OwnPaintDbo {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: String, required: true })
  ownerId: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true, enum: paintKinds })
  kind: PaintKind;

  @Prop({ type: String, required: true })
  hex: string;
}

export const OwnPaintSchema = SchemaFactory.createForClass(OwnPaintDbo);

OwnPaintSchema.index({ ownerId: 1 });
