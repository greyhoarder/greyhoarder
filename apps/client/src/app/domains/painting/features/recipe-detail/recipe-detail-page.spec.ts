import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { Recipe, Scheme } from '@greyhoarder/domain/painting';
import { RecipesStore } from '../../data/recipes-store';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import { RecipeDetailPage } from './recipe-detail-page';

const OLD_METAL: Recipe = {
  id: 'old-metal',
  name: 'Old metal',
  steps: [
    { technique: 'basecoat', paint: { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic' } },
    {
      technique: 'wash',
      paint: { id: 'agrax-earthshade', name: 'Agrax Earthshade', kind: 'wash' },
      note: 'let it dry fully',
    },
  ],
};

const GOFFS: Scheme = {
  id: 'goffs',
  name: 'Goffs',
  areas: [{ name: 'Metal', recipeId: 'old-metal' }, { name: 'Teeth' }, { name: 'Chains', recipeId: 'old-metal' }],
};

const BAD_MOONS: Scheme = { id: 'bad-moons', name: 'Bad Moons', areas: [{ name: 'Metal', recipeId: 'old-metal' }] };
const SQUIGS: Scheme = { id: 'squigs', name: 'Squigs', areas: [{ name: 'Skin' }] };

describe('Recipe page', () => {
  /** The page of a recipe once the server answered with the recipes of the user, or failed to. */
  async function showRecipe(
    id: string,
    adapter: Partial<HttpRecipesAdapter> = {},
    schemes: readonly Scheme[] | Error = [],
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve([OLD_METAL])), ...adapter } },
        {
          provide: HttpSchemesAdapter,
          useValue: {
            list: vi.fn(() => (schemes instanceof Error ? Promise.reject(schemes) : Promise.resolve(schemes))),
          },
        },
      ],
    });

    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    // The dialog opens in an overlay outside the component.
    const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

    return {
      find,
      navigate,
      steps: () =>
        [...document.querySelectorAll('[data-testid="recipe-step"]')].map((step) =>
          (step.textContent ?? '').replace(/\s+/g, ' ').trim(),
        ),
      click: async (testId: string) => {
        find(testId)?.click();
        await fixture.whenStable();
      },
    };
  }

  afterEach(() => TestBed.resetTestingModule());

  it('shows the steps in their order with their note', async () => {
    const { steps } = await showRecipe('old-metal');

    const [first, second] = steps();

    expect(steps()).toHaveLength(2);
    expect(first).toContain('Basecoat');
    expect(second).toContain('Wash');
    expect(second).toContain('let it dry fully');
  });

  it('says that the recipe does not exist when the user has none at this address', async () => {
    const { find } = await showRecipe('someone-elses');

    expect(find('recipe-missing')?.textContent.trim()).toBe('This recipe does not exist.');
  });

  it("says that the recipe can't be loaded when the server does not answer", async () => {
    const { find } = await showRecipe('old-metal', { list: () => Promise.reject(new Error('offline')) });

    expect(find('recipe-load-error')?.textContent.trim()).toBe(
      "Can't load this recipe right now. Try again in a moment.",
    );
    expect(find('recipe-missing')).toBeNull();
  });

  it('deletes the recipe only after the user confirmed it', async () => {
    const remove = vi.fn(() => Promise.resolve());
    const { click, navigate } = await showRecipe('old-metal', { delete: remove });

    await click('recipe-delete');
    await click('recipe-delete-cancel');

    expect(remove).not.toHaveBeenCalled();

    await click('recipe-delete');
    await click('recipe-delete-confirm');

    expect(remove).toHaveBeenCalledWith('old-metal');
    expect(navigate).toHaveBeenCalledWith(['/painting/recipes']);
    expect(TestBed.inject(RecipesStore).recipes()).toEqual([]);
  });

  it("says that the recipe can't be deleted when the server does not answer", async () => {
    const { click, find, navigate } = await showRecipe('old-metal', {
      delete: () => Promise.reject(new HttpErrorResponse({ status: 0 })),
    });

    await click('recipe-delete');
    await click('recipe-delete-confirm');

    expect(find('recipe-delete-error')?.textContent.trim()).toBe("Can't delete the recipe. Can't reach the server.");
    expect(find('recipe-delete-dialog')).not.toBeNull();
    expect(navigate).not.toHaveBeenCalled();
    expect(TestBed.inject(RecipesStore).recipes()).toEqual([OLD_METAL]);
  });

  it('shows the schemes that use the recipe with their areas', async () => {
    await showRecipe('old-metal', {}, [GOFFS, SQUIGS, BAD_MOONS]);

    const uses = [...document.querySelectorAll('[data-testid="recipe-use"]')].map((use) =>
      [...use.children].map((part) => part.textContent.trim()),
    );

    expect(uses).toEqual([
      ['Bad Moons', 'Metal'],
      ['Goffs', 'Metal, Chains'],
    ]);
  });

  it('names the schemes that use the recipe before it is deleted', async () => {
    const { click, find } = await showRecipe('old-metal', {}, [GOFFS, SQUIGS, BAD_MOONS]);

    await click('recipe-delete');

    expect(find('recipe-delete-dialog')?.textContent.replace(/\s+/g, ' ')).toContain(
      'Used in Bad Moons, Goffs; their areas stay without a recipe.',
    );
  });

  it("says that the schemes can't be checked before a recipe is deleted while they can't be loaded", async () => {
    const { click, find } = await showRecipe('old-metal', {}, new Error('offline'));

    await click('recipe-delete');

    expect(find('recipe-delete-dialog')?.textContent).toContain("Can't check right now which schemes use it.");
  });
});
