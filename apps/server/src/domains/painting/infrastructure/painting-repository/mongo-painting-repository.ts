import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { OwnPaint, Recipe, Scheme } from '@greyhoarder/domain/painting';
import { type Connection, type Model, mongo } from 'mongoose';
import { recipesWithChangedPaint } from '../../models/changed-paint.js';
import { schemesWithoutRecipe } from '../../models/deleted-recipe.js';
import { RecipeNameTakenError } from '../../models/errors/recipe-name-taken.error.js';
import { SchemeNameTakenError } from '../../models/errors/scheme-name-taken.error.js';
import { PaintingRepository } from '../../ports/painting-repository.js';
import { toOwnPaint, toRecipe, toRecipeDbo, toScheme, toSchemeDbo } from './mongo-painting-mappers.js';
import { OwnPaintDbo } from './schemas/mongo-own-paint-schema.js';
import { RecipeDbo } from './schemas/mongo-recipe-schema.js';
import { SchemeDbo } from './schemas/mongo-scheme-schema.js';

const DUPLICATE_KEY = 11000;

/** MongoDB adapter for what each user keeps for painting. */
@Injectable()
export class MongoPaintingRepository extends PaintingRepository {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(OwnPaintDbo.name)
    private readonly ownPaints: Model<OwnPaintDbo>,
    @InjectModel(RecipeDbo.name) private readonly recipes: Model<RecipeDbo>,
    @InjectModel(SchemeDbo.name) private readonly schemes: Model<SchemeDbo>,
  ) {
    super();
  }

  async findOwnPaints(ownerId: string): Promise<OwnPaint[]> {
    const paints = await this.ownPaints.find({ ownerId }).lean().exec();

    return paints.map(toOwnPaint);
  }

  async findOwnPaint(ownerId: string, id: string): Promise<OwnPaint | undefined> {
    const paint = await this.ownPaints.findOne({ _id: id, ownerId }).lean().exec();

    return paint === null ? undefined : toOwnPaint(paint);
  }

  async addOwnPaint(ownerId: string, { id, ...content }: OwnPaint): Promise<void> {
    await this.ownPaints.create({ _id: id, ownerId, ...content });
  }

  async updateOwnPaint(ownerId: string, paint: OwnPaint): Promise<void> {
    const { id, name, kind, hex } = paint;

    await this.connection.transaction(async (session) => {
      await this.ownPaints.updateOne({ _id: id, ownerId }, { name, kind, hex }, { session });
      const stored = await this.recipes.find({ ownerId }, undefined, { session }).lean().exec();

      for (const recipe of recipesWithChangedPaint(stored.map(toRecipe), paint)) {
        const { steps } = toRecipeDbo(ownerId, recipe);
        await this.recipes.updateOne({ _id: recipe.id, ownerId }, { steps }, { session });
      }
    });
  }

  async deleteOwnPaint(ownerId: string, id: string): Promise<void> {
    await this.ownPaints.deleteOne({ _id: id, ownerId }).exec();
  }

  async findRecipes(ownerId: string): Promise<Recipe[]> {
    const recipes = await this.recipes.find({ ownerId }).lean().exec();

    return recipes.map(toRecipe);
  }

  async findRecipe(ownerId: string, id: string): Promise<Recipe | undefined> {
    const recipe = await this.recipes.findOne({ _id: id, ownerId }).lean().exec();

    return recipe === null ? undefined : toRecipe(recipe);
  }

  async addRecipe(ownerId: string, recipe: Recipe): Promise<void> {
    await withUniqueName(
      () => this.recipes.create(toRecipeDbo(ownerId, recipe)),
      () => new RecipeNameTakenError(),
    );
  }

  async updateRecipe(ownerId: string, recipe: Recipe): Promise<void> {
    const { name, nameKey, steps } = toRecipeDbo(ownerId, recipe);
    await withUniqueName(
      () => this.recipes.updateOne({ _id: recipe.id, ownerId }, { name, nameKey, steps }).exec(),
      () => new RecipeNameTakenError(),
    );
  }

  async deleteRecipe(ownerId: string, id: string): Promise<void> {
    await this.connection.transaction(async (session) => {
      await this.recipes.deleteOne({ _id: id, ownerId }, { session });
      const stored = await this.schemes.find({ ownerId }, undefined, { session }).lean().exec();

      for (const scheme of schemesWithoutRecipe(stored.map(toScheme), id)) {
        const { areas } = toSchemeDbo(ownerId, scheme);
        await this.schemes.updateOne({ _id: scheme.id, ownerId }, { areas }, { session });
      }
    });
  }

  async findSchemes(ownerId: string): Promise<Scheme[]> {
    const schemes = await this.schemes.find({ ownerId }).lean().exec();

    return schemes.map(toScheme);
  }

  async addScheme(ownerId: string, scheme: Scheme): Promise<void> {
    await withUniqueName(
      () => this.schemes.create(toSchemeDbo(ownerId, scheme)),
      () => new SchemeNameTakenError(),
    );
  }

  async updateScheme(ownerId: string, scheme: Scheme): Promise<void> {
    const { name, nameKey, areas } = toSchemeDbo(ownerId, scheme);
    await withUniqueName(
      () => this.schemes.updateOne({ _id: scheme.id, ownerId }, { name, nameKey, areas }).exec(),
      () => new SchemeNameTakenError(),
    );
  }

  async deleteScheme(ownerId: string, id: string): Promise<void> {
    await this.schemes.deleteOne({ _id: id, ownerId }).exec();
  }

  async deleteAllOf(ownerId: string): Promise<void> {
    await this.connection.transaction(async (session) => {
      await this.schemes.deleteMany({ ownerId }, { session });
      await this.recipes.deleteMany({ ownerId }, { session });
      await this.ownPaints.deleteMany({ ownerId }, { session });
    });
  }
}

/** Two of the same name saved at the same time: only the unique index notices the second one. */
async function withUniqueName<T>(write: () => Promise<T>, nameTaken: () => Error): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) {
      throw nameTaken();
    }

    throw error;
  }
}
