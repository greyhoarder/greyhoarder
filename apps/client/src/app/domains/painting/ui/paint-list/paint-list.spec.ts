import { TestBed } from '@angular/core/testing';
import type { Paint } from '@greyhoarder/domain/painting';
import { PaintList } from './paint-list';

const LEADBELCHER: Paint = {
  id: 'leadbelcher',
  name: 'Leadbelcher',
  kind: 'metallic',
  hex: '#A5A1A0',
  brand: 'Citadel',
  range: 'Base',
};

const RUST: Paint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

describe('Paint list', () => {
  it("names the brand and range of a paint and marks the user's own", async () => {
    const fixture = TestBed.createComponent(PaintList);
    fixture.componentRef.setInput('paints', [LEADBELCHER, RUST]);

    await fixture.whenStable();

    const paints = [...(fixture.nativeElement as HTMLElement).querySelectorAll('[data-testid="paint-list-paint"]')].map(
      (paint) => paint.textContent,
    );

    expect(paints[0]).toContain('Citadel · Base');
    expect(paints[1]).toContain('Your own');
  });
});
