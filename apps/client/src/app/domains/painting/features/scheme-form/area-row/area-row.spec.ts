import { TestBed } from '@angular/core/testing';
import type { Recipe } from '@greyhoarder/domain/painting';
import { HttpRecipesAdapter } from '../../../infrastructure/http-recipes-adapter';
import type { AreaWithRecipe } from '../../../application/schemes/scheme-with-recipes';
import { AreaRow } from './area-row';

const ORK_SKIN: Recipe = {
  id: 'ork-skin',
  name: 'Ork skin',
  steps: [{ technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } }],
};

describe('Area of a scheme', () => {
  it('leaves the area without a recipe when the user chooses so', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: HttpRecipesAdapter, useValue: { list: vi.fn(() => Promise.resolve([ORK_SKIN])) } }],
    });
    let area: AreaWithRecipe = { name: 'Skin', recipe: ORK_SKIN };
    const fixture = TestBed.createComponent(AreaRow);
    fixture.componentRef.setInput('area', area);
    fixture.componentRef.setInput('number', 1);
    fixture.componentRef.setInput('isOpen', true);

    fixture.componentInstance.changed.subscribe((changes) => {
      area = { ...area, ...changes };
      fixture.componentRef.setInput('area', area);
    });

    await fixture.whenStable();
    const row: HTMLElement = fixture.nativeElement;

    row.querySelector<HTMLElement>('[data-testid="recipe-picker-none"]')?.click();
    await fixture.whenStable();

    expect(area).toEqual({ name: 'Skin' });
    expect(row.querySelector('[data-testid="scheme-form-area-recipe"]')?.textContent.trim()).toBe('Choose a recipe');
  });
});
