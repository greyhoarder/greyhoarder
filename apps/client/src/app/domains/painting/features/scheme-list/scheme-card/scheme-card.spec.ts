import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Recipe } from '@greyhoarder/domain/painting';
import type { SchemeWithRecipes } from '../../../application/schemes/scheme-with-recipes';
import { SchemeCard } from './scheme-card';

const ORK_SKIN: Recipe = {
  id: 'ork-skin',
  name: 'Ork skin',
  steps: [{ technique: 'basecoat', paint: { id: 'waaagh-flesh', name: 'Waaagh! Flesh', kind: 'opaque' } }],
};

const GOFFS: SchemeWithRecipes = {
  id: 'goffs',
  name: 'Goffs',
  areas: [{ name: 'Skin', recipe: ORK_SKIN }, { name: 'Base' }],
};

describe('Scheme card', () => {
  it('shows an area without a recipe as still open', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SchemeCard);
    fixture.componentRef.setInput('scheme', GOFFS);

    await fixture.whenStable();

    const areas = [...(fixture.nativeElement as HTMLElement).querySelectorAll('[aria-label="Areas"] li')];
    const [skin, base] = areas.map((area) => (area.textContent ?? '').replace(/\s+/g, ' ').trim());

    expect(skin).toContain('Ork skin');
    expect(base).toContain('Base');
    expect(base).toContain('No recipe yet');
  });
});
