import { TestBed } from '@angular/core/testing';
import type { Paint, Recipe } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../../infrastructure/http-recipes-adapter';
import { RecipePicker } from './recipe-picker';

const recipe = (name: string, paint: Paint): Recipe => ({ id: name, name, steps: [{ technique: 'basecoat', paint }] });

const RECIPES = [
  recipe('Ork skin', { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' }),
  recipe('Old metal', { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic' }),
];

describe('Recipe picker', () => {
  it.each([
    ['leadbelcher', 'Old metal'],
    ['ORK', 'Ork skin'],
  ])('finds a recipe by its name and the names of its paints', async (text, expected) => {
    TestBed.configureTestingModule({
      providers: [{ provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve(RECIPES)) } }],
    });
    const fixture = TestBed.createComponent(RecipePicker);
    await fixture.whenStable();
    const picker: HTMLElement = fixture.nativeElement;
    const search = picker.querySelector<HTMLInputElement>('[data-testid="recipe-picker-search"]')!;

    search.value = text;
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const found = [...picker.querySelectorAll('[data-testid="recipe-picker-result"]')];

    expect(found).toHaveLength(1);
    expect(found[0].textContent).toContain(expected);
  });
});
