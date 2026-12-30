import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Recipe, Scheme } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../infrastructure/http-recipes-adapter';
import { HttpSchemesAdapter } from '../../infrastructure/http-schemes-adapter';
import { PaintingLayout } from './painting-layout';

const recipe = (name: string): Recipe => ({
  id: name,
  name,
  steps: [{ technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } }],
});

const scheme = (name: string): Scheme => ({ id: name, name, areas: [{ name: 'Skin' }] });

describe('Painting layout', () => {
  it.each([
    [[recipe('Ork skin'), recipe('Old metal')], [scheme('Goffs')], '2 recipes · 1 scheme'],
    [[recipe('Ork skin')], [scheme('Goffs'), scheme('Bad Moons')], '1 recipe · 2 schemes'],
  ])('shows how many recipes and schemes the user has', async (recipes, schemes, inSummary) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(recipes)) } },
        { provide: HttpSchemesAdapter, useValue: { list: vi.fn(() => Promise.resolve(schemes)) } },
      ],
    });
    const fixture = TestBed.createComponent(PaintingLayout);

    await fixture.whenStable();

    const textOf = (testId: string) =>
      (fixture.nativeElement as HTMLElement)
        .querySelector(`[data-testid="${testId}"]`)
        ?.textContent.replace(/\s+/g, ' ')
        .trim() ?? '';

    expect(textOf('painting-summary')).toBe(inSummary);
    expect(textOf('painting-tab-recipes')).toBe(`Recipes ${recipes.length}`);
    expect(textOf('painting-tab-schemes')).toBe(`Schemes ${schemes.length}`);
  });
});
