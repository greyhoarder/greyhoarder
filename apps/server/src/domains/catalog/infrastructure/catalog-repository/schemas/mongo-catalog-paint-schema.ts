import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';

/** One version of a `CatalogPaint`; versioned like the other entries of the catalog (ADR-0005). */
@Schema({ collection: 'catalogPaints', timestamps: true })
export class CatalogPaintDbo {
  @Prop({ type: String, required: true })
  paintId: string;

  @Prop({ type: Number, required: true })
  version: number;

  @Prop({ type: Boolean, required: true })
  isLatest: boolean;

  @Prop({ type: Boolean, required: true })
  isRemoved: boolean;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  brand: string;

  @Prop({ type: String, required: true })
  range: string;

  @Prop({ type: String, required: true, enum: paintKinds })
  kind: PaintKind;

  @Prop({ type: String })
  hex?: string;

  @Prop({ type: String })
  code?: string;
}

export const CatalogPaintSchema = SchemaFactory.createForClass(CatalogPaintDbo);

CatalogPaintSchema.index({ paintId: 1, version: 1 }, { unique: true });
CatalogPaintSchema.index({ isLatest: 1 });
