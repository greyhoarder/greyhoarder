import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { Paint, Recipe, Scheme } from '@greyhoarder/domain/painting';
import { SchemesStore } from '../../data/schemes-store';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import { SchemeDetailPage } from './scheme-detail-page';

const LEADBELCHER: Paint = { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic' };
const BLACK: Paint = { id: 'abaddon-black', name: 'Abaddon Black', kind: 'opaque' };
const AGRAX: Paint = { id: 'agrax-earthshade', name: 'Agrax Earthshade', kind: 'wash' };

/** A recipe of two steps: a basecoat, washed with Agrax Earthshade. */
const washed = (id: string, name: string, paint: Paint): Recipe => ({
  id,
  name,
  steps: [
    { technique: 'basecoat', paint },
    { technique: 'wash', paint: AGRAX },
  ],
});

const RECIPES = [washed('old-metal', 'Old metal', LEADBELCHER), washed('black-armour', 'Black armour', BLACK)];

const GOFFS: Scheme = {
  id: 'goffs',
  name: 'Goffs',
  areas: [
    { name: 'Metal', recipeId: 'old-metal' },
    { name: 'Armour', recipeId: 'black-armour' },
  ],
};

describe('Scheme page', () => {
  /** The page of a scheme once the server answered with the schemes of the user, or failed to. */
  async function showScheme(id: string, adapter: Partial<HttpSchemesAdapter> = {}) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(RECIPES)) } },
        { provide: HttpSchemesAdapter, useValue: { list: vi.fn(() => Promise.resolve([GOFFS])), ...adapter } },
      ],
    });

    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SchemeDetailPage);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    // The dialog opens in an overlay outside the component.
    const all = (testId: string) => [...document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];

    return {
      all,
      find: (testId: string) => all(testId)[0],
      navigate,
      click: async (testId: string) => {
        all(testId)[0]?.click();
        await fixture.whenStable();
      },
    };
  }

  afterEach(() => TestBed.resetTestingModule());

  it('lists a paint that several recipes use only once', async () => {
    const { all } = await showScheme('goffs');

    const paints = all('paint-list-paint').map((paint) => paint.textContent);

    expect(paints).toHaveLength(3);
    expect(paints.filter((paint) => paint.includes('Agrax Earthshade'))).toHaveLength(1);
  });

  it('says that the scheme does not exist when the user has none at this address', async () => {
    const { find } = await showScheme('someone-elses');

    expect(find('scheme-missing')?.textContent.trim()).toBe('This scheme does not exist.');
  });

  it("says that the scheme can't be loaded when the server does not answer", async () => {
    const { find } = await showScheme('goffs', { list: () => Promise.reject(new Error('offline')) });

    expect(find('scheme-load-error')?.textContent.trim()).toBe(
      "Can't load this scheme right now. Try again in a moment.",
    );
    expect(find('scheme-missing')).toBeUndefined();
  });

  it('deletes the scheme only after the user confirmed it', async () => {
    const remove = vi.fn(() => Promise.resolve());
    const { click, navigate } = await showScheme('goffs', { delete: remove });

    await click('scheme-delete');
    await click('scheme-delete-cancel');

    expect(remove).not.toHaveBeenCalled();

    await click('scheme-delete');
    await click('scheme-delete-confirm');

    expect(remove).toHaveBeenCalledWith('goffs');
    expect(navigate).toHaveBeenCalledWith(['/painting/schemes']);
    expect(TestBed.inject(SchemesStore).schemes()).toEqual([]);
  });

  it("says that the scheme can't be deleted when the server does not answer", async () => {
    const { click, find, navigate } = await showScheme('goffs', {
      delete: () => Promise.reject(new HttpErrorResponse({ status: 0 })),
    });

    await click('scheme-delete');
    await click('scheme-delete-confirm');

    expect(find('scheme-delete-error')?.textContent.trim()).toBe("Can't delete the scheme. Can't reach the server.");
    expect(find('scheme-delete-dialog')).toBeDefined();
    expect(navigate).not.toHaveBeenCalled();
    expect(TestBed.inject(SchemesStore).schemes()).toEqual([GOFFS]);
  });
});
