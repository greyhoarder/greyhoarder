import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Paint, Recipe } from '@greyhoarder/domain/painting';
import { RecipeCard } from './recipe-card';

const LEADBELCHER: Paint = { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic', hex: '#A5A1A0' };
const AGRAX: Paint = { id: 'agrax-earthshade', name: 'Agrax Earthshade', kind: 'wash', hex: '#734F38' };

const OLD_METAL: Recipe = {
  id: 'old-metal',
  name: 'Old metal',
  steps: [
    { technique: 'basecoat', paint: LEADBELCHER },
    { technique: 'wash', paint: AGRAX },
    { technique: 'drybrush', paint: LEADBELCHER },
  ],
};

describe('Recipe card', () => {
  it('shows the number of steps and each paint once', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(RecipeCard);
    fixture.componentRef.setInput('recipe', OLD_METAL);

    await fixture.whenStable();

    const card: HTMLElement = fixture.nativeElement;
    const paints = [...card.querySelectorAll('[aria-label="Paints"] li')].map((paint) => paint.textContent.trim());

    expect(card.textContent).toContain('3 steps');
    expect(paints).toEqual(['Leadbelcher', 'Agrax Earthshade']);
  });
});
