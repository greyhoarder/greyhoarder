import { TestBed } from '@angular/core/testing';
import type { RecipeStep } from '@greyhoarder/domain/painting';
import { RecipeRamp } from './recipe-ramp';

const STEPS: readonly RecipeStep[] = [
  { technique: 'basecoat', paint: { id: 'leadbelcher', name: 'Leadbelcher', kind: 'metallic', hex: '#A5A1A0' } },
  { technique: 'wash', paint: { id: 'agrax', name: 'Agrax Earthshade', kind: 'wash', hex: '#734F38' } },
  { technique: 'contrast-coat', paint: { id: 'ork-flesh', name: 'Ork Flesh', kind: 'contrast' } },
  {
    technique: 'edge-highlight',
    paint: { id: 'stormhost', name: 'Stormhost Silver', kind: 'metallic', hex: '#E6E6EA' },
  },
];

describe('Color bands of a recipe', () => {
  it('shows one band per step', async () => {
    const fixture = TestBed.createComponent(RecipeRamp);
    fixture.componentRef.setInput('steps', STEPS);

    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).children).toHaveLength(4);
  });
});
