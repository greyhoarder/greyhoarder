import { TestBed } from '@angular/core/testing';
import { PaintSwatch } from './paint-swatch';

describe('Paint swatch', () => {
  async function isMarkedAsUnknown(hex: string | undefined): Promise<boolean> {
    const fixture = TestBed.createComponent(PaintSwatch);
    fixture.componentRef.setInput('kind', 'opaque');
    fixture.componentRef.setInput('hex', hex);
    await fixture.whenStable();

    return (fixture.nativeElement as HTMLElement).querySelector('[data-testid="paint-unknown-color"]') !== null;
  }

  it('marks a paint without a known color instead of making one up', async () => {
    const withoutColor = await isMarkedAsUnknown(undefined);
    const withColor = await isMarkedAsUnknown('#42713D');

    expect(withoutColor).toBe(true);
    expect(withColor).toBe(false);
  });
});
