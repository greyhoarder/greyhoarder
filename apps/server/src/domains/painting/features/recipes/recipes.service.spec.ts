import type { CatalogPaint } from '@greyhoarder/domain/catalog';
import type { OwnPaint, Recipe } from '@greyhoarder/domain/painting';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import type { CatalogPaintQueries } from '../../../catalog/api/index.js';
import { RecipeNameTakenError } from '../../models/errors/recipe-name-taken.error.js';
import type { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownRecipeError } from './errors/unknown-recipe.error.js';
import { UnknownStepPaintError } from './errors/unknown-step-paint.error.js';
import { type RecipeContent, RecipesService } from './recipes.service.js';

const LEADBELCHER: CatalogPaint = {
  id: 'games-workshop/base/leadbelcher',
  name: 'Leadbelcher',
  brand: 'Citadel',
  range: 'Base',
  kind: 'metallic',
};

const BENS_RUST: OwnPaint = { id: 'bens-rust', name: 'Rust', kind: 'texture', hex: '#8a4a2b' };

const OLD_METAL: Recipe = {
  id: 'old-metal',
  name: 'Old metal',
  steps: [{ technique: 'basecoat', paint: LEADBELCHER }],
};

const BLACK_ARMOUR: Recipe = { ...OLD_METAL, id: 'black-armour', name: 'Black armour' };

function withPaint(name: string, paintId: string): RecipeContent {
  return { name, steps: [{ technique: 'basecoat', paintId }] };
}

/** Anna has two recipes, ben an own paint; records what is stored. */
function setUp(catalogPaints: readonly CatalogPaint[] = [LEADBELCHER]) {
  const recipesOf = (ownerId: string) => (ownerId === 'anna' ? [OLD_METAL, BLACK_ARMOUR] : []);
  const addRecipe = vi.fn<PaintingRepository['addRecipe']>(() => Promise.resolve());
  const updateRecipe = vi.fn<PaintingRepository['updateRecipe']>(() => Promise.resolve());
  const deleteRecipe = vi.fn<PaintingRepository['deleteRecipe']>(() => Promise.resolve());

  const painting = partialFake<PaintingRepository>({
    findOwnPaints: vi.fn((ownerId) => Promise.resolve(ownerId === 'ben' ? [BENS_RUST] : [])),
    findRecipes: vi.fn((ownerId) => Promise.resolve(recipesOf(ownerId))),
    findRecipe: vi.fn((ownerId, id) => Promise.resolve(recipesOf(ownerId).find((recipe) => recipe.id === id))),
    addRecipe,
    updateRecipe,
    deleteRecipe,
  });

  const catalog = partialFake<CatalogPaintQueries>({
    findPaints: vi.fn((ids) => Promise.resolve(catalogPaints.filter((paint) => ids.includes(paint.id)))),
  });

  return { service: new RecipesService(painting, catalog), addRecipe, updateRecipe, deleteRecipe };
}

describe('Recipes service', () => {
  it('refuses a name the user already has, ignoring case', async () => {
    const { service, addRecipe, updateRecipe } = setUp();
    const sameName = withPaint('old metal', LEADBELCHER.id);

    const adding = () => service.add('anna', sameName);
    const renaming = () => service.update('anna', BLACK_ARMOUR.id, sameName);

    await expect(adding()).rejects.toThrow(RecipeNameTakenError);
    await expect(renaming()).rejects.toThrow(RecipeNameTakenError);
    expect(addRecipe).not.toHaveBeenCalled();
    expect(updateRecipe).not.toHaveBeenCalled();
  });

  it('lets a changed recipe keep its name', async () => {
    const { service, updateRecipe } = setUp();

    const content: RecipeContent = {
      name: 'Old metal',
      steps: [
        { technique: 'basecoat', paintId: LEADBELCHER.id },
        { technique: 'drybrush', paintId: LEADBELCHER.id },
      ],
    };

    const changed = await service.update('anna', OLD_METAL.id, content);

    expect(changed.name).toBe('Old metal');
    expect(changed.steps.map((step) => step.technique)).toEqual(['basecoat', 'drybrush']);
    expect(updateRecipe).toHaveBeenCalledWith('anna', changed);
  });

  it("refuses a paint that is neither in the catalog nor one of the user's own", async () => {
    const { service, addRecipe } = setUp();

    const madeUp = () => service.add('anna', withPaint('Rust', 'made-up'));
    const ofSomeoneElse = () => service.add('anna', withPaint('Rust', BENS_RUST.id));

    await expect(madeUp()).rejects.toThrow(UnknownStepPaintError);
    await expect(ofSomeoneElse()).rejects.toThrow(UnknownStepPaintError);
    expect(addRecipe).not.toHaveBeenCalled();
  });

  it('treats a recipe of another user as not existing when it is opened, changed or deleted', async () => {
    const { service, updateRecipe, deleteRecipe } = setUp();

    const opening = () => service.find('ben', OLD_METAL.id);
    const changing = () => service.update('ben', OLD_METAL.id, withPaint('Mine', LEADBELCHER.id));
    const deleting = () => service.delete('ben', OLD_METAL.id);

    await expect(opening()).rejects.toThrow(UnknownRecipeError);
    await expect(changing()).rejects.toThrow(UnknownRecipeError);
    await expect(deleting()).rejects.toThrow(UnknownRecipeError);
    expect(updateRecipe).not.toHaveBeenCalled();
    expect(deleteRecipe).not.toHaveBeenCalled();
  });

  it('keeps showing a paint that the catalog no longer has', async () => {
    const { service } = setUp([]);

    const recipe = await service.find('anna', OLD_METAL.id);

    expect(recipe.steps[0]?.paint).toEqual(LEADBELCHER);
  });

  it('lets a recipe with a paint that is gone be changed and copied', async () => {
    const { service } = setUp([]);

    const twoCoats: RecipeContent = {
      name: 'Old metal',
      steps: [
        { technique: 'basecoat', paintId: LEADBELCHER.id },
        { technique: 'layer', paintId: LEADBELCHER.id },
      ],
    };

    const changed = await service.update('anna', OLD_METAL.id, twoCoats);
    const copied = await service.add('anna', withPaint('Old metal copy', LEADBELCHER.id));

    expect(changed.steps.map((step) => step.paint)).toEqual([LEADBELCHER, LEADBELCHER]);
    expect(copied.steps.map((step) => step.paint)).toEqual([LEADBELCHER]);
  });
});
