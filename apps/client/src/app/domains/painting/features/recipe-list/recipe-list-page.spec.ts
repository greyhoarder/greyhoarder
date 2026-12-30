import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Recipe } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { RecipeListPage } from './recipe-list-page';

const ORK_SKIN: Recipe = {
  id: 'ork-skin',
  name: 'Ork skin',
  steps: [{ technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } }],
};

const OLD_METAL: Recipe = {
  id: 'old-metal',
  name: 'Old metal',
  steps: [{ technique: 'basecoat', paint: { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic' } }],
};

describe('Recipes page', () => {
  /** The page once the server answered, or failed to. */
  async function showRecipes(list: () => Promise<readonly Recipe[]>) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: HttpRecipesAdapter, useValue: { list: vi.fn(list) } }],
    });

    return openPage();
  }

  async function openPage() {
    const fixture = TestBed.createComponent(RecipeListPage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const find = (testId: string) => page.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

    return {
      find,
      names: () =>
        [...page.querySelectorAll('[data-testid="recipe-card-link"]')].map((link) => link.textContent.trim()),
      search: async (text: string) => {
        const field = find('recipes-search') as HTMLInputElement;
        field.value = text;
        field.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      },
    };
  }

  it('shows the recipes of the user sorted by name', async () => {
    const { names } = await showRecipes(() => Promise.resolve([ORK_SKIN, OLD_METAL]));

    expect(names()).toEqual(['Old metal', 'Ork skin']);
  });

  it.each([
    ['leadbelcher', 'Old metal'],
    ['ORK', 'Ork skin'],
  ])('finds recipes by their name and the names of their paints while typing', async (text, expected) => {
    const { names, search } = await showRecipes(() => Promise.resolve([ORK_SKIN, OLD_METAL]));

    await search(text);

    expect(names()).toEqual([expected]);
  });

  it('says "No recipes match." when nothing matches the search', async () => {
    const { find, search } = await showRecipes(() => Promise.resolve([ORK_SKIN, OLD_METAL]));

    await search('xyz');

    expect(find('recipes-none-found')?.textContent.trim()).toBe('No recipes match.');
  });

  it('says that there are no recipes yet when the user has none', async () => {
    const { find } = await showRecipes(() => Promise.resolve([]));

    expect(find('recipes-empty')?.textContent).toContain('No recipes yet.');
    expect(find('recipes-search')).toBeNull();
  });

  it("says that the recipes can't be loaded when the server does not answer", async () => {
    const { find } = await showRecipes(() => Promise.reject(new Error('offline')));

    expect(find('recipes-load-error')?.textContent.trim()).toBe(
      "Can't load your recipes right now. Try again in a moment.",
    );
    expect(find('recipes-empty')).toBeNull();
  });

  it('shows what changed on another device when the page is opened again', async () => {
    let stored = [ORK_SKIN];
    const first = await showRecipes(() => Promise.resolve(stored));
    const before = first.names();

    stored = [ORK_SKIN, OLD_METAL];
    const { names } = await openPage();

    expect(before).toEqual(['Ork skin']);
    expect(names()).toEqual(['Old metal', 'Ork skin']);
  });

  it('keeps showing the recipes while they are loaded again', async () => {
    const answers = [Promise.resolve([ORK_SKIN]), new Promise<Recipe[]>(() => undefined)];
    const list = vi.fn(() => answers.shift() ?? Promise.reject(new Error('asked too often')));
    await showRecipes(list);

    const again = TestBed.createComponent(RecipeListPage);
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2));

    expect(again.nativeElement.querySelector('[data-testid="recipe-card-link"]')?.textContent.trim()).toBe('Ork skin');
  });
});
