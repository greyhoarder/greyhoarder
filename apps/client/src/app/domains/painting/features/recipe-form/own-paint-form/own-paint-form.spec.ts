import { TestBed } from '@angular/core/testing';
import { OwnPaintForm } from './own-paint-form';

describe('Own paint form', () => {
  /** The form for a new paint, whose name starts with what the user searched for. */
  async function createPaint(suggestedName: string) {
    const fixture = TestBed.createComponent(OwnPaintForm);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentRef.setInput('suggestedName', suggestedName);
    await fixture.whenStable();
    const form: HTMLElement = fixture.nativeElement;
    const find = <T extends HTMLElement>(testId: string) => form.querySelector<T>(`[data-testid="${testId}"]`);

    return {
      submitted,
      find,
      submit: async () => {
        find('own-paint-submit')?.click();
        await fixture.whenStable();
      },
    };
  }

  it('says "Give the paint a name." when an own paint has no name', async () => {
    const { find, submit, submitted } = await createPaint('  ');

    await submit();

    expect(find('own-paint-error')?.textContent.trim()).toBe('Give the paint a name.');
    expect(submitted).not.toHaveBeenCalled();
  });
});
