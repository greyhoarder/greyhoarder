import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type PaintKind, paintKinds } from '@greyhoarder/domain/catalog';
import { type Technique, techniques } from '@greyhoarder/domain/painting';

/** A `Paint` as it was when the recipe was saved. */
@Schema({ _id: false })
export class RecipePaintDbo {
  @Prop({ type: String, required: true })
  paintId: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true, enum: paintKinds })
  kind: PaintKind;

  @Prop({ type: String })
  hex?: string;

  @Prop({ type: String })
  brand?: string;

  @Prop({ type: String })
  range?: string;

  @Prop({ type: String })
  code?: string;
}

const RecipePaintSchema = SchemaFactory.createForClass(RecipePaintDbo);

/** Stored form of a `PaintMix`, its ratio as two named numbers. */
@Schema({ _id: false })
export class PaintMixDbo {
  @Prop({ type: RecipePaintSchema, required: true })
  paint: RecipePaintDbo;

  /** Parts of the step's own paint. */
  @Prop({ type: Number, required: true })
  stepParts: number;

  /** Parts of the paint mixed in. */
  @Prop({ type: Number, required: true })
  mixParts: number;
}

const PaintMixSchema = SchemaFactory.createForClass(PaintMixDbo);

/** Stored form of a `RecipeStep`. */
@Schema({ _id: false })
export class RecipeStepDbo {
  @Prop({ type: String, required: true, enum: techniques })
  technique: Technique;

  @Prop({ type: RecipePaintSchema, required: true })
  paint: RecipePaintDbo;

  @Prop({ type: PaintMixSchema })
  mix?: PaintMixDbo;

  @Prop({ type: String })
  place?: string;

  @Prop({ type: String })
  note?: string;
}

const RecipeStepSchema = SchemaFactory.createForClass(RecipeStepDbo);

/** Stored form of a `Recipe`; its `_id` is the recipe's `id`. */
@Schema({ collection: 'recipes', timestamps: true })
export class RecipeDbo {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: String, required: true })
  ownerId: string;

  @Prop({ type: String, required: true })
  name: string;

  /** The name in the form that tells recipes apart (`nameKey`). */
  @Prop({ type: String, required: true })
  nameKey: string;

  @Prop({ type: [RecipeStepSchema], required: true })
  steps: RecipeStepDbo[];
}

export const RecipeSchema = SchemaFactory.createForClass(RecipeDbo);

RecipeSchema.index({ ownerId: 1, nameKey: 1 }, { unique: true });
RecipeSchema.index({ 'steps.paint.paintId': 1 });
RecipeSchema.index({ 'steps.mix.paint.paintId': 1 });
