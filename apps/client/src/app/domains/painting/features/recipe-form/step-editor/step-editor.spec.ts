import { TestBed } from '@angular/core/testing';
import type { Paint, PaintPage, StepDraft } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { StepEditor } from './step-editor';

const ORK_FLESH: Paint = { id: 'ork-flesh', name: 'Ork Flesh', kind: 'contrast', brand: 'Citadel', range: 'Contrast' };

const MEDIUM: Paint = {
  id: 'contrast-medium',
  name: 'Contrast Medium',
  kind: 'clear',
  brand: 'Citadel',
  range: 'Technical',
};

const RUST: Paint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

describe('Step editor', () => {
  /** The editor as the recipe form uses it: it shows the step as it was changed. The search finds the paints by name. */
  async function edit(start: StepDraft, ...found: Paint[]) {
    const search = vi.fn((text: string): Promise<PaintPage> => {
      const paints = found.filter((paint) => paint.name === text);

      return Promise.resolve({ paints, total: paints.length });
    });

    TestBed.configureTestingModule({
      providers: [{ provide: HttpPaintsAdapter, useValue: { search, delete: vi.fn(() => Promise.resolve()) } }],
    });

    const fixture = TestBed.createComponent(StepEditor);
    let step = start;
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('number', 1);

    fixture.componentInstance.changed.subscribe((changes) => {
      step = { ...step, ...changes };
      fixture.componentRef.setInput('step', step);
    });

    fixture.componentInstance.paintDeleted.subscribe(() => {
      step = { ...step, paint: undefined };
      fixture.componentRef.setInput('step', step);
    });

    await fixture.whenStable();
    const editor: HTMLElement = fixture.nativeElement;
    const all = (testId: string) => [...editor.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];

    const enter = async (testId: string, text: string) => {
      const field = all(testId)[0] as HTMLInputElement;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    const click = async (element: HTMLElement | undefined) => {
      element?.click();
      await fixture.whenStable();
    };

    return {
      all,
      click,
      enter,
      step: () => step,
      chooseFoundPaint: async (paint = found[0]) => {
        await enter('paint-search', paint.name);
        await click(all('paint-result')[0]);
      },
    };
  }

  it('keeps the note of a step', async () => {
    const { enter, step } = await edit({ technique: 'wash', paint: ORK_FLESH }, ORK_FLESH);

    await enter('step-note', 'let it dry fully');

    expect(step()).toEqual({ technique: 'wash', paint: ORK_FLESH, note: 'let it dry fully' });
  });

  it('takes the paint the user chose as the paint of the step', async () => {
    const { chooseFoundPaint, step } = await edit({ technique: 'contrast-coat' }, ORK_FLESH);

    await chooseFoundPaint();

    expect(step()).toEqual({ technique: 'contrast-coat', paint: ORK_FLESH });
  });

  it('mixes in a second paint at 1:1 and keeps each part from 1 to 9', async () => {
    const { all, chooseFoundPaint, click, step } = await edit({ technique: 'glaze', paint: ORK_FLESH }, MEDIUM);

    await click(all('step-mix')[0]);
    await chooseFoundPaint();

    expect(step().paint).toEqual(ORK_FLESH);
    expect(step().mix).toEqual({ paint: MEDIUM, ratio: [1, 1] });

    await click(all('step-ratio-less')[0]);

    expect(step().mix?.ratio).toEqual([1, 1]);

    for (let press = 0; press < 10; press++) {
      await click(all('step-ratio-more')[0]);
    }

    expect(step().mix?.ratio).toEqual([9, 1]);

    await click(all('step-ratio-more')[1]);

    expect(step().mix?.ratio).toEqual([9, 2]);
  });

  it('keeps the second paint of a mix when the first one is removed', async () => {
    const thinned: StepDraft = { technique: 'glaze', paint: ORK_FLESH, mix: { paint: MEDIUM, ratio: [2, 1] } };
    const { all, click, step } = await edit(thinned, MEDIUM);

    await click(all('step-paint-remove')[0]);

    expect(step()).toEqual({ technique: 'glaze', paint: MEDIUM });
  });

  it("takes the next paint as the step's own when the paint to mix with was deleted", async () => {
    const { all, chooseFoundPaint, click, enter, step } = await edit({ technique: 'glaze', paint: RUST }, RUST, MEDIUM);
    // The dialog opens in an overlay outside the editor.
    const confirmButton = () => document.querySelector<HTMLElement>('[data-testid="paint-delete-confirm"]');

    await click(all('step-mix')[0]);
    await enter('paint-search', RUST.name);
    await click(all('paint-edit')[0]);
    await click(all('own-paint-delete')[0]);
    await click(confirmButton() ?? undefined);
    await chooseFoundPaint(MEDIUM);

    expect(step()).toEqual({ technique: 'glaze', paint: MEDIUM });
  });

  it('moves the focus to the chosen paint, also when it is mixed in', async () => {
    const { all, chooseFoundPaint, click } = await edit({ technique: 'glaze' }, ORK_FLESH, MEDIUM);

    await chooseFoundPaint(ORK_FLESH);
    const afterChoosing = document.activeElement?.textContent.trim();
    await click(all('step-mix')[0]);
    await chooseFoundPaint(MEDIUM);

    expect(afterChoosing).toBe('Ork Flesh');
    expect(document.activeElement?.textContent.trim()).toBe('Contrast Medium');
  });

  it('moves the focus to the paint search when a paint is removed', async () => {
    const { all, click } = await edit({ technique: 'glaze', paint: ORK_FLESH }, MEDIUM);

    await click(all('step-paint-remove')[0]);

    expect(document.activeElement).toBe(all('paint-search')[0]);
  });
});
