import { TestBed } from '@angular/core/testing';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { OwnPaintForm } from './own-paint-form';

describe('Own paint form', () => {
  /** The form for a new paint, whose name starts with what the user searched for. */
  async function createPaint(suggestedName: string) {
    const add = vi.fn(() => Promise.reject(new Error('offline')));
    TestBed.configureTestingModule({ providers: [{ provide: HttpPaintsAdapter, useValue: { add } }] });
    const fixture = TestBed.createComponent(OwnPaintForm);
    fixture.componentRef.setInput('suggestedName', suggestedName);
    await fixture.whenStable();
    const form: HTMLElement = fixture.nativeElement;
    const find = <T extends HTMLElement>(testId: string) => form.querySelector<T>(`[data-testid="${testId}"]`);

    return {
      add,
      find,
      submit: async () => {
        find('own-paint-submit')?.click();
        await fixture.whenStable();
      },
    };
  }

  it('says "Give the paint a name." when an own paint has no name', async () => {
    const { add, find, submit } = await createPaint('  ');

    await submit();

    expect(find('own-paint-error')?.textContent.trim()).toBe('Give the paint a name.');
    expect(add).not.toHaveBeenCalled();
  });

  it("says that the paint can't be saved when the server does not answer", async () => {
    const { find, submit } = await createPaint("Grandpa's rust");

    await submit();

    expect(find('own-paint-error')?.textContent.trim()).toBe(
      "Can't create the paint right now. Try again in a moment.",
    );
    expect(find<HTMLInputElement>('own-paint-name')?.value).toBe("Grandpa's rust");
  });
});
