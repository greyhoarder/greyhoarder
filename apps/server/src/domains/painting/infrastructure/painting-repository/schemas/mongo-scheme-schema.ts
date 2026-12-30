import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** Stored form of a `SchemeArea`. */
@Schema({ _id: false })
export class SchemeAreaDbo {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String })
  recipeId?: string;
}

const SchemeAreaSchema = SchemaFactory.createForClass(SchemeAreaDbo);

/** Stored form of a `Scheme`; its `_id` is the scheme's `id`. */
@Schema({ collection: 'schemes', timestamps: true })
export class SchemeDbo {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: String, required: true })
  ownerId: string;

  @Prop({ type: String, required: true })
  name: string;

  /** The name in the form that tells schemes apart (`nameKey`). */
  @Prop({ type: String, required: true })
  nameKey: string;

  @Prop({ type: [SchemeAreaSchema], required: true })
  areas: SchemeAreaDbo[];
}

export const SchemeSchema = SchemaFactory.createForClass(SchemeDbo);

SchemeSchema.index({ ownerId: 1, nameKey: 1 }, { unique: true });
SchemeSchema.index({ 'areas.recipeId': 1 });
