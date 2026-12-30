import type { Recipe, Scheme } from '@greyhoarder/domain/painting';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import { SchemeNameTakenError } from '../../models/errors/scheme-name-taken.error.js';
import type { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownAreaRecipeError } from './errors/unknown-area-recipe.error.js';
import { UnknownSchemeError } from './errors/unknown-scheme.error.js';
import { type SchemeContent, SchemesService } from './schemes.service.js';

const ORK_SKIN: Recipe = {
  id: 'ork-skin',
  name: 'Ork skin',
  steps: [{ technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } }],
};

const BENS_SKIN: Recipe = { ...ORK_SKIN, id: 'bens-skin' };
const GOFFS: Scheme = { id: 'goffs', name: 'Goffs', areas: [{ name: 'Skin', recipeId: ORK_SKIN.id }] };
const BAD_MOONS: Scheme = { ...GOFFS, id: 'bad-moons', name: 'Bad Moons' };

/** Anna has two schemes and a recipe, ben only a recipe; records what is stored. */
function setUp() {
  const schemesOf = (ownerId: string) => (ownerId === 'anna' ? [GOFFS, BAD_MOONS] : []);
  const addScheme = vi.fn<PaintingRepository['addScheme']>(() => Promise.resolve());
  const updateScheme = vi.fn<PaintingRepository['updateScheme']>(() => Promise.resolve());
  const deleteScheme = vi.fn<PaintingRepository['deleteScheme']>(() => Promise.resolve());

  const painting = partialFake<PaintingRepository>({
    findRecipes: vi.fn((ownerId) => Promise.resolve([ownerId === 'anna' ? ORK_SKIN : BENS_SKIN])),
    findSchemes: vi.fn((ownerId) => Promise.resolve(schemesOf(ownerId))),
    addScheme,
    updateScheme,
    deleteScheme,
  });

  return { service: new SchemesService(painting), addScheme, updateScheme, deleteScheme };
}

describe('Schemes service', () => {
  it('refuses a name the user already has, ignoring case', async () => {
    const { service, addScheme, updateScheme } = setUp();
    const sameName: SchemeContent = { name: 'goffs', areas: [{ name: 'Skin' }] };

    const adding = () => service.add('anna', sameName);
    const renaming = () => service.update('anna', BAD_MOONS.id, sameName);

    await expect(adding()).rejects.toThrow(SchemeNameTakenError);
    await expect(renaming()).rejects.toThrow(SchemeNameTakenError);
    expect(addScheme).not.toHaveBeenCalled();
    expect(updateScheme).not.toHaveBeenCalled();
  });

  it('lets a changed scheme keep its name', async () => {
    const { service, updateScheme } = setUp();
    const moreAreas: SchemeContent = { name: 'Goffs', areas: [...GOFFS.areas, { name: 'Base' }] };

    const changed = await service.update('anna', GOFFS.id, moreAreas);

    expect(changed).toEqual({ id: GOFFS.id, ...moreAreas });
    expect(updateScheme).toHaveBeenCalledWith('anna', changed);
  });

  it('refuses a recipe the user does not have', async () => {
    const { service, addScheme } = setUp();

    const withRecipe = (recipeId: string): SchemeContent => ({
      name: 'Snakebites',
      areas: [{ name: 'Skin', recipeId }],
    });

    const madeUp = () => service.add('anna', withRecipe('made-up'));
    const ofSomeoneElse = () => service.add('anna', withRecipe(BENS_SKIN.id));

    await expect(madeUp()).rejects.toThrow(UnknownAreaRecipeError);
    await expect(ofSomeoneElse()).rejects.toThrow(UnknownAreaRecipeError);
    expect(addScheme).not.toHaveBeenCalled();
  });

  it('treats a scheme of another user as not existing when it is changed or deleted', async () => {
    const { service, updateScheme, deleteScheme } = setUp();

    const changing = () => service.update('ben', GOFFS.id, { name: 'Mine', areas: [{ name: 'Skin' }] });
    const deleting = () => service.delete('ben', GOFFS.id);

    await expect(changing()).rejects.toThrow(UnknownSchemeError);
    await expect(deleting()).rejects.toThrow(UnknownSchemeError);
    expect(updateScheme).not.toHaveBeenCalled();
    expect(deleteScheme).not.toHaveBeenCalled();
  });
});
