import { TestBed } from '@angular/core/testing';
import type { StepDraft } from '@greyhoarder/domain/painting';
import { StepSurface } from './step-surface';

describe('Picture of a step', () => {
  it('hides the picture of a step from screen readers', async () => {
    const steps: StepDraft[] = [{ technique: 'wash' }];
    const fixture = TestBed.createComponent(StepSurface);
    fixture.componentRef.setInput('steps', steps);

    await fixture.whenStable();

    const picture = (fixture.nativeElement as HTMLElement).querySelector('svg');

    expect(picture?.getAttribute('aria-hidden')).toBe('true');
  });
});
