import { TestBed } from '@angular/core/testing';
import type { Paint, StepDraft } from '@greyhoarder/domain/painting';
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

describe('Step editor', () => {
  /** The editor as the recipe form uses it: it shows the step as it was changed. The search always finds one paint. */
  async function edit(start: StepDraft, found: Paint) {
    TestBed.configureTestingModule({
      providers: [{ provide: HttpPaintsAdapter, useValue: { search: vi.fn(() => Promise.resolve([found])) } }],
    });

    const fixture = TestBed.createComponent(StepEditor);
    let step = start;
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('number', 1);

    fixture.componentInstance.changed.subscribe((changes) => {
      step = { ...step, ...changes };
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
      chooseFoundPaint: async () => {
        await enter('paint-search', found.name);
        await click(all('paint-result')[0]);
      },
    };
  }

  it('explains the chosen technique', async () => {
    const { all, click, step } = await edit({ technique: 'basecoat' }, ORK_FLESH);
    const drybrush = all('step-technique').find((tile) => tile.textContent.trim() === 'Drybrush');

    await click(drybrush);

    expect(step().technique).toBe('drybrush');
    expect(all('step-technique-hint')[0]?.textContent).toContain('Wipe the brush almost clean');
  });

  it('keeps the place and the note of a step', async () => {
    const { enter, step } = await edit({ technique: 'wash', paint: ORK_FLESH }, ORK_FLESH);

    await enter('step-place', 'recesses');
    await enter('step-note', 'let it dry fully');

    expect(step()).toEqual({ technique: 'wash', paint: ORK_FLESH, place: 'recesses', note: 'let it dry fully' });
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
});
