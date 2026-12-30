import { TestBed } from '@angular/core/testing';
import type { RecipeStep } from '@greyhoarder/domain/painting';
import { StepPaints } from './step-paints';

const THINNED_ORK_FLESH: RecipeStep = {
  technique: 'contrast-coat',
  paint: { id: 'ork-flesh', name: 'Ork Flesh', kind: 'contrast' },
  mix: { paint: { id: 'contrast-medium', name: 'Contrast Medium', kind: 'clear' }, ratio: [2, 1] },
};

describe('Paints of a step', () => {
  it('shows both paints of a mix and their ratio', async () => {
    const fixture = TestBed.createComponent(StepPaints);
    fixture.componentRef.setInput('step', THINNED_ORK_FLESH);

    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent;

    expect(text).toContain('Ork Flesh');
    expect(text).toContain('Contrast Medium');
    expect(text).toContain('2:1');
  });
});
