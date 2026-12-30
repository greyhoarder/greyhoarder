import type { OwnPaint, Recipe, Scheme } from '@greyhoarder/domain/painting';

/** What each user keeps for painting; every method reaches only what belongs to the owner. */
export abstract class PaintingRepository {
  abstract findOwnPaints(ownerId: string): Promise<OwnPaint[]>;

  /** Undefined if the owner has no paint with this id, also when it is another user's. */
  abstract findOwnPaint(ownerId: string, id: string): Promise<OwnPaint | undefined>;

  abstract addOwnPaint(ownerId: string, paint: OwnPaint): Promise<void>;

  /** Replaces the name, kind and color of the owner's paint with this id, also in the recipes that use it. */
  abstract updateOwnPaint(ownerId: string, paint: OwnPaint): Promise<void>;

  /** The recipes that use it keep it as it was. */
  abstract deleteOwnPaint(ownerId: string, id: string): Promise<void>;

  abstract findRecipes(ownerId: string): Promise<Recipe[]>;

  /** Undefined if the owner has no recipe with this id, also when it is another user's. */
  abstract findRecipe(ownerId: string, id: string): Promise<Recipe | undefined>;

  /** @throws RecipeNameTakenError when another recipe of the owner got the name meanwhile */
  abstract addRecipe(ownerId: string, recipe: Recipe): Promise<void>;

  /**
   * Replaces the name and steps of the owner's recipe with this id.
   *
   * @throws RecipeNameTakenError when another recipe of the owner got the name meanwhile
   */
  abstract updateRecipe(ownerId: string, recipe: Recipe): Promise<void>;

  /** Its areas in the owner's schemes stay, without a recipe. */
  abstract deleteRecipe(ownerId: string, id: string): Promise<void>;

  abstract findSchemes(ownerId: string): Promise<Scheme[]>;

  /** @throws SchemeNameTakenError when another scheme of the owner got the name meanwhile */
  abstract addScheme(ownerId: string, scheme: Scheme): Promise<void>;

  /**
   * Replaces the name and areas of the owner's scheme with this id.
   *
   * @throws SchemeNameTakenError when another scheme of the owner got the name meanwhile
   */
  abstract updateScheme(ownerId: string, scheme: Scheme): Promise<void>;

  abstract deleteScheme(ownerId: string, id: string): Promise<void>;

  /** Deletes every scheme, recipe and own paint of the owner. */
  abstract deleteAllOf(ownerId: string): Promise<void>;
}
