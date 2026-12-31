import { TestBed } from '@angular/core/testing';
import type { Paint } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter, type PaintSearch } from '../../../infrastructure/http-paints-adapter';
import { PaintPicker } from './paint-picker';

const BLACK_GREEN: Paint = {
  id: 'black-green',
  name: 'Black Green',
  kind: 'ink',
  hex: '#243A2B',
  brand: 'Vallejo',
  range: 'Game Color Ink',
  code: '72.090',
};

const MILITARUM_GREEN: Paint = {
  id: 'militarum-green',
  name: 'Militarum Green',
  kind: 'contrast',
  brand: 'Citadel',
  range: 'Contrast',
};

const GREEDY_GOLD: Paint = {
  id: 'greedy-gold',
  name: 'Greedy Gold',
  kind: 'metallic',
  brand: 'The Army Painter',
  range: 'Warpaints',
};

const GOLD_YELLOW: Paint = {
  id: 'gold-yellow',
  name: 'Gold Yellow',
  kind: 'opaque',
  brand: 'Vallejo',
  range: 'Model Color',
};

const PAINTS = [BLACK_GREEN, MILITARUM_GREEN, GREEDY_GOLD, GOLD_YELLOW];

/** Finds as the server does, as far as these tests need it. */
const findByNameAndKind = ({ text, kind }: PaintSearch): Promise<readonly Paint[]> =>
  Promise.resolve(
    PAINTS.filter(
      (paint) => paint.name.toLowerCase().includes(text.toLowerCase()) && (kind === undefined || paint.kind === kind),
    ),
  );

describe('Paint picker', () => {
  /** The picker after the user searched for the text. */
  async function searchFor(
    text: string,
    search: HttpPaintsAdapter['search'] = findByNameAndKind,
    add?: HttpPaintsAdapter['add'],
  ) {
    TestBed.configureTestingModule({
      providers: [{ provide: HttpPaintsAdapter, useValue: { search: vi.fn(search), add } }],
    });

    const fixture = TestBed.createComponent(PaintPicker);
    const chosen = vi.fn<(paint: Paint) => void>();
    fixture.componentInstance.chosen.subscribe(chosen);
    await fixture.whenStable();
    const picker: HTMLElement = fixture.nativeElement;
    const all = (testId: string) => [...picker.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];
    const field = all('paint-search')[0] as HTMLInputElement;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    return {
      all,
      chosen,
      click: async (testId: string) => {
        all(testId)[0]?.click();
        await fixture.whenStable();
      },
      results: () => all('paint-result').map((result) => result.textContent.replace(/\s+/g, ' ').trim()),
      pressKind: async (label: string) => {
        all('paint-kind')
          .find((kind) => kind.textContent.trim() === label)
          ?.click();
        await fixture.whenStable();
      },
    };
  }

  it('shows the paints found with their brand, range and code', async () => {
    const { results } = await searchFor('green');

    const [blackGreen, militarumGreen] = results();

    expect(results()).toHaveLength(2);
    expect(blackGreen).toContain('Black Green');
    expect(blackGreen).toContain('Vallejo · Game Color Ink · 72.090');
    expect(blackGreen).not.toContain('no known color');
    expect(militarumGreen).toContain('Citadel · Contrast · no known color');
  });

  it('narrows the paints to one kind until it is pressed again', async () => {
    const { pressKind, results } = await searchFor('gold');

    await pressKind('Metallic');
    const metallic = results();
    await pressKind('Metallic');
    const every = results();

    expect(metallic).toHaveLength(1);
    expect(metallic[0]).toContain('Greedy Gold');
    expect(every).toHaveLength(2);
  });

  it('says "No paints match." when nothing is found', async () => {
    const { all } = await searchFor('xyz');

    expect(all('paint-none-found')[0]?.textContent.trim()).toBe('No paints match.');
  });

  it("says that the paints can't be searched when the server does not answer", async () => {
    const { all } = await searchFor('green', () => Promise.reject(new Error('offline')));

    expect(all('paint-search-error')[0]?.textContent.trim()).toBe(
      "Can't search the paints right now. Try again in a moment.",
    );
    expect(all('paint-none-found')).toHaveLength(0);
  });

  it("creates a paint of the user's own and takes it for the step", async () => {
    const add = vi.fn<HttpPaintsAdapter['add']>((content) => Promise.resolve({ ...content, id: 'rust' }));
    const { all, chosen, click } = await searchFor("Grandpa's rust", findByNameAndKind, add);

    await click('paint-create');
    await click('own-paint-submit');

    expect(add).toHaveBeenCalledWith(expect.objectContaining({ name: "Grandpa's rust" }));
    expect(chosen).toHaveBeenCalledWith(expect.objectContaining({ id: 'rust', name: "Grandpa's rust" }));
    expect(all('paint-create-form')).toHaveLength(0);
  });

  it('lets the user create a paint only once the search has answered', async () => {
    let answer: (paints: readonly Paint[]) => void = () => undefined;
    const search = () => new Promise<readonly Paint[]>((resolve) => (answer = resolve));
    const createButton = () => document.querySelector<HTMLButtonElement>('[data-testid="paint-create"]');

    // The picker is stable only after the answer, so what it shows before is read from the document.
    const searched = searchFor("Grandpa's rust", search);
    await vi.waitFor(() => expect(createButton()).not.toBeNull());
    const isDisabledBefore = createButton()?.disabled;
    answer([]);
    const { all, click } = await searched;
    await click('paint-create');

    expect(isDisabledBefore).toBe(true);
    expect(all('paint-create-form')).toHaveLength(1);
  });

  it("lets the user create a paint when the paints can't be searched", async () => {
    const { all, click } = await searchFor("Grandpa's rust", () => Promise.reject(new Error('offline')));

    await click('paint-create');

    expect(all('paint-create-form')).toHaveLength(1);
  });
});
