import type { Scheme } from '@greyhoarder/domain/painting';
import { schemesWithoutRecipe } from './deleted-recipe.js';

describe('Deleting a recipe', () => {
  it('keeps the area without a recipe when its recipe is deleted', () => {
    const goffs: Scheme = {
      id: 'goffs',
      name: 'Goffs',
      areas: [
        { name: 'Skin', recipeId: 'ork-skin' },
        { name: 'Metal', recipeId: 'old-metal' },
      ],
    };

    const squigs: Scheme = { id: 'squigs', name: 'Squigs', areas: [{ name: 'Skin', recipeId: 'squig-skin' }] };

    const changed = schemesWithoutRecipe([goffs, squigs], 'old-metal');

    expect(changed).toEqual([{ ...goffs, areas: [{ name: 'Skin', recipeId: 'ork-skin' }, { name: 'Metal' }] }]);
  });
});
