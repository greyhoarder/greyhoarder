import { TestBed } from '@angular/core/testing';
import type { OwnPaint, Paint, PaintPage } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';
import { PaintPicker } from './paint-picker';

const BLACK_GREEN: Paint = {
  id: 'vallejo/game-color-ink/black-green',
  name: 'Black Green',
  kind: 'ink',
  hex: '#243A2B',
  brand: 'Vallejo',
  range: 'Game Color Ink',
  code: '72.090',
};

const MILITARUM_GREEN: Paint = {
  id: 'games-workshop/contrast/militarum-green',
  name: 'Militarum Green',
  kind: 'contrast',
  brand: 'Citadel',
  range: 'Contrast',
};

const GREEDY_GOLD: Paint = {
  id: 'the-army-painter/warpaints/greedy-gold',
  name: 'Greedy Gold',
  kind: 'metallic',
  brand: 'The Army Painter',
  range: 'Warpaints',
};

const GOLD_YELLOW: Paint = {
  id: 'vallejo/model-color/gold-yellow',
  name: 'Gold Yellow',
  kind: 'opaque',
  brand: 'Vallejo',
  range: 'Model Color',
};

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

const PAINTS = [BLACK_GREEN, MILITARUM_GREEN, GREEDY_GOLD, GOLD_YELLOW];

const NOTHING_FOUND: PaintPage = { paints: [], total: 0 };

/** Finds by name as the server does, 50 at a time. */
function searchIn(paints: readonly Paint[]): HttpPaintsAdapter['search'] {
  return (text, offset) => {
    const found = paints.filter((paint) => paint.name.toLowerCase().includes(text.toLowerCase()));

    return Promise.resolve({ paints: found.slice(offset, offset + 50), total: found.length });
  };
}

describe('Paint picker', () => {
  /** The picker after the user searched for the text. */
  async function searchFor(
    text: string,
    search: HttpPaintsAdapter['search'] = searchIn(PAINTS),
    add?: HttpPaintsAdapter['add'],
  ) {
    const searched = vi.fn(search);

    TestBed.configureTestingModule({
      providers: [{ provide: HttpPaintsAdapter, useValue: { search: searched, add } }],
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
      searched,
      searchText: () => field.value,
      click: async (testId: string) => {
        all(testId)[0]?.click();
        await fixture.whenStable();
      },
      results: () => all('paint-result').map((result) => result.textContent.replace(/\s+/g, ' ').trim()),
      groups: () =>
        all('paint-group').map((group) => ({
          name: group.getAttribute('aria-label'),
          paints: [...group.querySelectorAll('[data-testid="paint-result"]')].map((result) =>
            result.textContent.replace(/\s+/g, ' ').trim(),
          ),
        })),
      scrollToEnd: async () => {
        // Without a layout every place in the list is its end.
        all('paint-list')[0]?.dispatchEvent(new Event('scroll'));
        await fixture.whenStable();
      },
      type: async (newText: string) => {
        field.value = newText;
        field.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      },
    };
  }

  it('shows the paints found with their brand, range and code', async () => {
    const { groups } = await searchFor('green');

    const [inks, contrasts] = groups();

    expect(groups()).toHaveLength(2);
    expect(inks?.name).toBe('Vallejo · Game Color Ink');
    expect(inks?.paints[0]).toContain('Black Green');
    expect(inks?.paints[0]).toContain('72.090');
    expect(inks?.paints[0]).not.toContain('no known color');
    expect(contrasts?.name).toBe('Citadel · Contrast');
    expect(contrasts?.paints[0]).toContain('Militarum Green · no known color');
  });

  it('says "No paints match "xyz"." when nothing is found', async () => {
    const { all } = await searchFor('xyz');

    expect(all('paint-none-found')[0]?.textContent.trim()).toBe('No paints match "xyz".');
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
    const { all, chosen, click } = await searchFor("Grandpa's rust", searchIn(PAINTS), add);

    await click('paint-create');
    await click('own-paint-submit');

    expect(add).toHaveBeenCalledWith(expect.objectContaining({ name: "Grandpa's rust" }));
    expect(chosen).toHaveBeenCalledWith(expect.objectContaining({ id: 'rust', name: "Grandpa's rust" }));
    expect(all('paint-create-form')).toHaveLength(0);
  });

  it('takes a created paint for the step when the search is emptied while it is saved', async () => {
    let finishSaving: () => void = () => undefined;

    const add: HttpPaintsAdapter['add'] = (content) =>
      new Promise((resolve) => (finishSaving = () => resolve({ ...content, id: 'rust' })));

    const { chosen, click, type } = await searchFor("Grandpa's rust", searchIn(PAINTS), add);

    await click('paint-create');
    await click('own-paint-submit');
    await type('');
    finishSaving();

    await vi.waitFor(() => expect(chosen).toHaveBeenCalledWith(expect.objectContaining({ name: "Grandpa's rust" })));
  });

  it('lets the user create a paint only once the search has answered', async () => {
    let answer: (page: PaintPage) => void = () => undefined;
    const search = () => new Promise<PaintPage>((resolve) => (answer = resolve));

    const createButton = () => document.querySelector<HTMLButtonElement>('[data-testid="paint-create"]');

    // The picker is stable only after the answer, so what it shows before is read from the document.
    const searched = searchFor("Grandpa's rust", search);
    await vi.waitFor(() => expect(createButton()).not.toBeNull());
    const isDisabledBefore = createButton()?.disabled;
    answer(NOTHING_FOUND);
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

  it("groups the paints found by range, the user's own first", async () => {
    const greenskinFlesh: Paint = { ...MILITARUM_GREEN, id: 'greenskin-flesh', name: 'Greenskin Flesh' };
    // In the order of the server.
    const paints = [RUST, greenskinFlesh, MILITARUM_GREEN, GREEDY_GOLD, BLACK_GREEN, GOLD_YELLOW];

    const { groups } = await searchFor('g', searchIn(paints));

    expect(groups()).toEqual([
      { name: 'Your own', paints: [expect.stringContaining("Grandpa's rust")] },
      {
        name: 'Citadel · Contrast',
        paints: [expect.stringContaining('Greenskin Flesh'), expect.stringContaining('Militarum Green')],
      },
      { name: 'The Army Painter · Warpaints', paints: [expect.stringContaining('Greedy Gold')] },
      { name: 'Vallejo · Game Color Ink', paints: [expect.stringContaining('Black Green')] },
      { name: 'Vallejo · Model Color', paints: [expect.stringContaining('Gold Yellow')] },
    ]);
  });

  it('shows more paints when the list is scrolled to its end', async () => {
    const paints = Array.from({ length: 60 }, (_, index) => ({
      ...GOLD_YELLOW,
      id: `vallejo/model-color/${index}`,
      name: `Yellow ${index}`,
    }));

    const { results, scrollToEnd } = await searchFor('yellow', searchIn(paints));
    const before = results();

    await scrollToEnd();

    expect(before).toHaveLength(50);
    expect(results()).toHaveLength(60);
    expect(results().slice(0, 50)).toEqual(before);
    expect(results()[59]).toContain('Yellow 59');
  });

  it("says that more paints can't be loaded and keeps those already listed", async () => {
    const paints = Array.from({ length: 60 }, (_, index) => ({ ...GOLD_YELLOW, id: `yellow-${index}` }));

    const { all, results, scrollToEnd } = await searchFor('yellow', (text, offset) =>
      offset === 0 ? searchIn(paints)(text, offset) : Promise.reject(new Error('offline')),
    );

    await scrollToEnd();

    expect(all('paint-more-error')[0]?.textContent.trim()).toBe(
      "Can't load more paints right now. Try again in a moment.",
    );
    expect(results()).toHaveLength(50);
  });

  it('lets the user create a paint while more paints are loading', async () => {
    const paints = Array.from({ length: 60 }, (_, index) => ({ ...GOLD_YELLOW, id: `yellow-${index}` }));

    const { all, searched } = await searchFor('yellow', (text, offset) =>
      offset === 0 ? searchIn(paints)(text, offset) : new Promise(() => undefined),
    );

    // The picker is not stable until the missing answer arrives, so it is rendered by hand.
    all('paint-list')[0]?.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(searched).toHaveBeenCalledWith('yellow', 50));
    TestBed.tick();
    all('paint-create')[0]?.click();
    TestBed.tick();

    expect(all('paint-create-form')).toHaveLength(1);
  });

  it('tells screen readers no number of paints when the search fails', async () => {
    const { all, type } = await searchFor('green', (text, offset) =>
      text === 'green' ? searchIn(PAINTS)(text, offset) : Promise.reject(new Error('offline')),
    );

    const count = () => all('paint-count')[0]?.textContent.trim();
    const before = count();

    await type('gold');

    expect(before).toBe('2 paints');
    expect(count()).toBe('');
  });

  it('starts at the top of the list with another search', async () => {
    const { all, type } = await searchFor('green');
    const list = all('paint-list')[0] as HTMLElement;

    list.scrollTop = 300;
    await type('gold');

    expect(all('paint-list')[0]).toBe(list);
    expect(list.scrollTop).toBe(0);
  });

  it('shows no paints until the user searches', async () => {
    const { all, results, searched, type } = await searchFor('');
    const listsBefore = all('paint-list');
    const searchesBefore = searched.mock.calls.length;

    await type('green');

    expect(listsBefore).toHaveLength(0);
    expect(searchesBefore).toBe(0);
    expect(results()).toHaveLength(2);
  });

  it('ends the search once a paint is chosen', async () => {
    const { all, chosen, click, searchText } = await searchFor('green');

    await click('paint-result');

    expect(chosen).toHaveBeenCalledExactlyOnceWith(BLACK_GREEN);
    expect(searchText()).toBe('');
    expect(all('paint-list')).toHaveLength(0);
  });
});
