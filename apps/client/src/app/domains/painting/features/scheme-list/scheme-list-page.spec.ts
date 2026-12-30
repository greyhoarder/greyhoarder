import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Recipe, Scheme } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import { SchemeListPage } from './scheme-list-page';

const recipe = (id: string, name: string): Recipe => ({
  id,
  name,
  steps: [{ technique: 'basecoat', paint: { id: 'abaddon-black', name: 'Abaddon Black', kind: 'opaque' } }],
});

const RECIPES = [recipe('black-armour', 'Black armour'), recipe('yellow-armour', 'Yellow armour')];
const GOFFS: Scheme = { id: 'goffs', name: 'Goffs', areas: [{ name: 'Armour', recipeId: 'black-armour' }] };

const BAD_MOONS: Scheme = {
  id: 'bad-moons',
  name: 'Bad Moons',
  areas: [{ name: 'Armour', recipeId: 'yellow-armour' }],
};

describe('Schemes page', () => {
  /** The page once the server answered, or failed to. */
  async function showSchemes(list: () => Promise<readonly Scheme[]>) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(RECIPES)) } },
        { provide: HttpSchemesAdapter, useValue: { list: vi.fn(list) } },
      ],
    });

    const fixture = TestBed.createComponent(SchemeListPage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const find = (testId: string) => page.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

    return {
      find,
      names: () =>
        [...page.querySelectorAll('[data-testid="scheme-card-link"]')].map((link) => link.textContent.trim()),
      search: async (text: string) => {
        const field = find('schemes-search') as HTMLInputElement;
        field.value = text;
        field.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      },
    };
  }

  it('shows the schemes of the user sorted by name', async () => {
    const { names } = await showSchemes(() => Promise.resolve([GOFFS, BAD_MOONS]));

    expect(names()).toEqual(['Bad Moons', 'Goffs']);
  });

  it('finds a scheme by the name of one of its recipes', async () => {
    const { names, search } = await showSchemes(() => Promise.resolve([GOFFS, BAD_MOONS]));

    await search('black armour');

    expect(names()).toEqual(['Goffs']);
  });

  it('says that there are no schemes yet when the user has none', async () => {
    const { find } = await showSchemes(() => Promise.resolve([]));

    expect(find('schemes-empty')?.textContent).toContain('No schemes yet.');
    expect(find('schemes-search')).toBeNull();
  });

  it("says that the schemes can't be loaded when the server does not answer", async () => {
    const { find } = await showSchemes(() => Promise.reject(new Error('offline')));

    expect(find('schemes-load-error')?.textContent.trim()).toBe(
      "Can't load your schemes right now. Try again in a moment.",
    );
    expect(find('schemes-empty')).toBeNull();
  });
});
