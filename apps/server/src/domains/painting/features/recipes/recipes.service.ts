import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  isNameTaken,
  type Paint,
  paintsOf,
  parseRecipe,
  type Recipe,
  type RecipeDraft,
  type Technique,
} from '@greyhoarder/domain/painting';
import { CatalogPaintQueries } from '../../../catalog/api/index.js';
import { RecipeNameTakenError } from '../../models/errors/recipe-name-taken.error.js';
import { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownRecipeError } from './errors/unknown-recipe.error.js';
import { UnknownStepPaintError } from './errors/unknown-step-paint.error.js';

/** What the user wrote down for a recipe; its paints by their ids. */
export interface RecipeContent {
  readonly name: string;
  readonly steps: readonly {
    readonly technique: Technique;
    readonly paintId?: string;
    readonly mix?: {
      readonly paintId: string;
      readonly ratio: readonly [number, number];
    };
    readonly note?: string;
  }[];
}

/** The painting recipes of a user (RECIPES). */
@Injectable()
export class RecipesService {
  constructor(
    private readonly painting: PaintingRepository,
    private readonly catalog: CatalogPaintQueries,
  ) {}

  /** The user's recipes, sorted by name. */
  async list(ownerId: string): Promise<Recipe[]> {
    const recipes = await this.painting.findRecipes(ownerId);

    return recipes.sort((a, b) => a.name.localeCompare(b.name));
  }

  async find(ownerId: string, id: string): Promise<Recipe> {
    const recipe = await this.painting.findRecipe(ownerId, id);

    if (recipe === undefined) {
      throw new UnknownRecipeError();
    }

    return recipe;
  }

  async add(ownerId: string, content: RecipeContent): Promise<Recipe> {
    const recipe = await this.toRecipe(ownerId, randomUUID(), content);
    await this.painting.addRecipe(ownerId, recipe);

    return recipe;
  }

  async update(ownerId: string, id: string, content: RecipeContent): Promise<Recipe> {
    await this.find(ownerId, id);
    const recipe = await this.toRecipe(ownerId, id, content);
    await this.painting.updateRecipe(ownerId, recipe);

    return recipe;
  }

  async delete(ownerId: string, id: string): Promise<void> {
    await this.find(ownerId, id);
    await this.painting.deleteRecipe(ownerId, id);
  }

  private async toRecipe(ownerId: string, id: string, content: RecipeContent): Promise<Recipe> {
    const [recipes, ownPaints, catalogPaints] = await Promise.all([
      this.painting.findRecipes(ownerId),
      this.painting.findOwnPaints(ownerId),
      this.catalog.findPaints(paintIdsOf(content)),
    ]);

    // Those of the recipes come first, so that a paint that still exists is taken as it is now.
    const paints = [...recipes.flatMap(paintsOf), ...ownPaints, ...catalogPaints];
    const recipe = parseRecipe(toDraft(id, content, paints));

    if (isNameTaken(recipe, recipes)) {
      throw new RecipeNameTakenError();
    }

    return recipe;
  }
}

function paintIdsOf({ steps }: RecipeContent): string[] {
  return steps.flatMap(({ paintId, mix }) => [paintId, mix?.paintId]).filter((id) => id !== undefined);
}

/** The recipe with its paints as they are now, so it outlasts changes of the catalog. */
function toDraft(id: string, { name, steps }: RecipeContent, paints: readonly Paint[]): RecipeDraft {
  const paintsById = new Map(paints.map((paint) => [paint.id, paint]));

  const paintOf = (paintId: string): Paint => {
    const paint = paintsById.get(paintId);

    if (paint === undefined) {
      throw new UnknownStepPaintError();
    }

    return paint;
  };

  return {
    id,
    name,
    steps: steps.map(({ paintId, mix, ...step }) => ({
      ...step,
      paint: paintId === undefined ? undefined : paintOf(paintId),
      mix: mix && { paint: paintOf(mix.paintId), ratio: mix.ratio },
    })),
  };
}
