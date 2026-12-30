import { InvalidRecipeError } from './errors/invalid-recipe.error.js';
import type { Paint } from './paint.js';
import { parseRecipe, type RecipeDraft } from './recipe.js';

const WAAAGH_FLESH: Paint = { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque', hex: '#0b3b36' };
const CONTRAST_MEDIUM: Paint = { id: 'contrast-medium', name: 'Contrast Medium', kind: 'clear' };

function orkSkin(recipe: Partial<RecipeDraft> = {}): RecipeDraft {
  return { id: 'ork-skin', name: 'Ork skin', steps: [{ technique: 'basecoat', paint: WAAAGH_FLESH }], ...recipe };
}

function mixed(ratio: readonly [number, number]): RecipeDraft {
  return orkSkin({
    steps: [{ technique: 'contrast-coat', paint: WAAAGH_FLESH, mix: { paint: CONTRAST_MEDIUM, ratio } }],
  });
}

describe('Recipe', () => {
  it.each(['', '   '])('refuses a recipe without a name', (name) => {
    const nameless = orkSkin({ name });

    const parse = () => parseRecipe(nameless);

    expect(parse).toThrow(new InvalidRecipeError('A recipe needs a name.'));
  });

  it('refuses a recipe without steps', () => {
    const empty = orkSkin({ steps: [] });

    const parse = () => parseRecipe(empty);

    expect(parse).toThrow(new InvalidRecipeError('A recipe needs at least one step.'));
  });

  it('refuses a step without a paint', () => {
    const incomplete = orkSkin({ steps: [{ technique: 'basecoat', paint: WAAAGH_FLESH }, { technique: 'wash' }] });

    const parse = () => parseRecipe(incomplete);

    expect(parse).toThrow(new InvalidRecipeError('Step 2 needs a paint.'));
  });

  it('refuses a mix with parts below 1 or above 9', () => {
    const parse = (ratio: readonly [number, number]) => () => parseRecipe(mixed(ratio));

    expect(parse([0, 1])).toThrow(InvalidRecipeError);
    expect(parse([1, 10])).toThrow(InvalidRecipeError);
    expect(parse([10, 1])).toThrow(InvalidRecipeError);
    expect(parse([1, 1])).not.toThrow();
    expect(parse([9, 1])).not.toThrow();
  });
});
