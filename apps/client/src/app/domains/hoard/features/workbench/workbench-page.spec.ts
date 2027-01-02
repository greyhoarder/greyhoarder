import { HttpErrorResponse } from '@angular/common/http';
import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import type { Box, HobbyStatus, Mini } from '@greyhoarder/domain/hoard';
import { HttpBoxesAdapter } from '../../infrastructure/http-boxes-adapter';
import { HttpMinisAdapter } from '../../infrastructure/http-minis-adapter';
import { HttpPartsAdapter } from '../../infrastructure/http-parts-adapter';
import { WorkbenchPage } from './workbench-page';

const ORKS = 'warhammer-40000/orks';
const MARINES = 'warhammer-40000/space-marines';
const DARK_ANGELS = 'warhammer-40000/dark-angels';

const FACTIONS = {
  names: new Map([
    [ORKS, 'Orks'],
    [MARINES, 'Space Marines'],
    [DARK_ANGELS, 'Dark Angels'],
  ]),
  partOf: new Map([[DARK_ANGELS, MARINES]]),
};

const BOXES: Box[] = [
  { id: 'burnas', name: 'Burna Boyz', factionIds: [ORKS], tags: [], addedOn: '2026-10-24', number: 1 },
  { id: 'dread', name: 'Deff Dread', factionIds: [ORKS], tags: [], addedOn: '2026-10-24', number: 1 },
];

const mini = (id: string, name: string, status: HobbyStatus, differs: Partial<Mini> = {}): Mini => ({
  id,
  name,
  factionIds: [ORKS],
  status,
  parts: [],
  isOnWorkbench: true,
  ...differs,
});

const DREAD = mini('d1', 'Deff Dread', 'built', { boxId: 'dread' });
const NOB = mini('n1', 'Nob', 'primed');
const BURNAS = ['b1', 'b2', 'b3'].map((id) => mini(id, 'Burna Boy', 'built', { boxId: 'burnas' }));

describe('Workbench page', () => {
  let fixture: ComponentFixture<WorkbenchPage>;
  let page: HTMLElement;
  /** The minis as the server has them; changes are applied to them unless the server fails. */
  let stored: Mini[];
  let change: ReturnType<typeof vi.fn<HttpMinisAdapter['change']>>;

  async function showPage(minis: readonly Mini[], load: () => Promise<void> = async () => undefined): Promise<void> {
    stored = [...minis];
    change = vi.fn<HttpMinisAdapter['change']>(async (ids, changes) => {
      stored = stored.map((kept) => {
        if (!ids.includes(kept.id)) {
          return kept;
        }

        const status = changes.status ?? kept.status;

        const isOnWorkbench =
          status === 'done'
            ? false
            : changes.workbench === undefined
              ? kept.isOnWorkbench
              : changes.workbench === 'put-on';

        return { ...kept, status, isOnWorkbench };
      });

      return { minis: stored.filter((kept) => ids.includes(kept.id)), ownFactionNames: new Map() };
    });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: HttpBoxesAdapter,
          useValue: { list: vi.fn(async () => ({ boxes: BOXES, factionNames: new Map() })) },
        },
        { provide: HttpPartsAdapter, useValue: { list: vi.fn(async () => []) } },
        {
          provide: HttpMinisAdapter,
          useValue: {
            list: vi.fn(async () => {
              await load();

              return { minis: stored, factionNames: FACTIONS.names, systemNames: new Map(), partOf: FACTIONS.partOf };
            }),
            change: (...args: Parameters<HttpMinisAdapter['change']>) => change(...args),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(WorkbenchPage);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  const byTestId = (testId: string): HTMLElement[] =>
    Array.from(page.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

  const textOf = (testId: string): string => byTestId(testId)[0]?.textContent?.trim().replace(/\s+/g, ' ') ?? '';

  const column = (status: HobbyStatus): HTMLElement | undefined =>
    byTestId('workbench-column').find((element) => element.getAttribute('data-status') === status);

  const cardsIn = (status: HobbyStatus): string[] =>
    Array.from(column(status)?.querySelectorAll<HTMLElement>('[data-testid="workbench-card"]') ?? []).map((card) =>
      [
        card.querySelector('[data-testid="workbench-card-name"]')?.textContent?.trim(),
        card.querySelector('[data-testid="workbench-card-count"]')?.textContent?.trim(),
      ]
        .filter(Boolean)
        .join(' '),
    );

  const counts = (): string[] => byTestId('workbench-column-count').map((count) => count.textContent?.trim() ?? '');

  /**
   * What the board is told when the card or the line of a group is dropped on a column or on "Take off the workbench",
   * or outside the board after it was there.
   */
  async function drop(
    testId: 'workbench-card' | 'workbench-mini',
    index: number,
    target: HobbyStatus | 'off',
    { isOutside = false } = {},
  ): Promise<void> {
    const dragged = fixture.debugElement.queryAll(By.css(`[data-testid="${testId}"]`))[index];

    const list = fixture.debugElement
      .queryAll(By.directive(CdkDropList))
      .find((candidate) => candidate.injector.get(CdkDropList).data === target);

    if (isOutside) {
      // jsdom has no layout, so the board has no size and ends at 0.
      dragged?.triggerEventHandler('cdkDragMoved', { pointerPosition: { x: 0, y: 1 } });
    }

    list?.triggerEventHandler('cdkDropListDropped', {
      item: dragged?.injector.get(CdkDrag),
      container: list.injector.get(CdkDropList),
    });
    await fixture.whenStable();
  }

  async function search(query: string): Promise<void> {
    const field = byTestId('workbench-search')[0] as HTMLInputElement;
    field.value = query;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows the columns Built, Primed, Painted and Done with the number of their minis', async () => {
    await showPage([DREAD, NOB, mini('x', 'Boy', 'painted', { isOnWorkbench: false })]);

    expect(byTestId('workbench-column').map((element) => element.querySelector('h2')?.textContent?.trim())).toEqual([
      expect.stringContaining('Built'),
      expect.stringContaining('Primed'),
      expect.stringContaining('Painted'),
      expect.stringContaining('Done'),
    ]);
    expect(counts()).toEqual(['1', '1', '0', '0']);
  });

  it('says how many minis from how many boxes are on the workbench', async () => {
    await showPage([DREAD]);
    const one = textOf('workbench-summary');

    await showPage([DREAD, ...BURNAS]);

    expect(one).toBe('1 mini from 1 box');
    expect(textOf('workbench-summary')).toBe('4 minis from 2 boxes');
  });

  it('says that the workbench is empty and links to the hoard', async () => {
    await showPage([mini('x', 'Boy', 'painted', { isOnWorkbench: false })]);

    const empty = byTestId('workbench-empty')[0];

    expect(empty?.textContent).toContain('Nothing on your workbench.');
    expect(empty?.querySelector('a')?.getAttribute('href')).toBe('/hoard');
    expect(byTestId('workbench-column')).toHaveLength(0);
    expect(byTestId('workbench-search')).toHaveLength(0);
  });

  it('says what to drag into an empty Done column', async () => {
    await showPage([DREAD]);

    const empty = (status: HobbyStatus) =>
      column(status)?.querySelector('[data-testid="workbench-column-empty"]')?.textContent?.trim();

    expect(empty('done')).toBe('Drag finished minis here. They leave the workbench.');
    expect(empty('primed')).toBe('Nothing here.');
  });

  it('moves a mini to the status of the column it is dropped on', async () => {
    await showPage([DREAD]);

    await drop('workbench-card', 0, 'primed');

    expect(change).toHaveBeenCalledWith(['d1'], { status: 'primed' });
    expect(cardsIn('primed')).toEqual(['Deff Dread']);
    expect(counts()).toEqual(['0', '1', '0', '0']);
  });

  it('shows a dropped mini in its new column before the server has answered', async () => {
    await showPage([DREAD]);
    change.mockReturnValueOnce(new Promise(() => undefined));

    await drop('workbench-card', 0, 'primed');

    expect(cardsIn('primed')).toEqual(['Deff Dread']);
    expect(counts()).toEqual(['0', '1', '0', '0']);
  });

  it('changes nothing when a mini is dropped outside the board', async () => {
    await showPage([DREAD]);

    await drop('workbench-card', 0, 'primed', { isOutside: true });

    expect(change).not.toHaveBeenCalled();
    expect(cardsIn('built')).toEqual(['Deff Dread']);
  });

  it('hides the text of an empty column while a card is held over it', async () => {
    await showPage([DREAD]);
    const text = column('primed')?.querySelector<HTMLElement>('[data-testid="workbench-column-empty"]');

    const list = fixture.debugElement
      .queryAll(By.directive(CdkDropList))
      .find((candidate) => candidate.injector.get(CdkDropList).data === 'primed');

    const atRest = text?.hidden;

    list?.triggerEventHandler('cdkDropListEntered');
    await fixture.whenStable();
    const whileOver = text?.hidden;
    list?.triggerEventHandler('cdkDropListExited');
    await fixture.whenStable();

    expect([atRest, whileOver, text?.hidden]).toEqual([false, true, false]);
  });

  it('moves every mini of a group together', async () => {
    await showPage(BURNAS);

    await drop('workbench-card', 0, 'primed');

    expect(change).toHaveBeenCalledWith(['b1', 'b2', 'b3'], { status: 'primed' });
    expect(cardsIn('primed')).toEqual(['Burna Boy ×3']);
  });

  it('moves one mini of an opened group on its own', async () => {
    await showPage(BURNAS);
    byTestId('workbench-card-toggle')[0]?.click();
    await fixture.whenStable();

    await drop('workbench-mini', 0, 'primed');

    expect(change).toHaveBeenCalledWith(['b1'], { status: 'primed' });
    expect(cardsIn('built')).toEqual(['Burna Boy ×2']);
    expect(cardsIn('primed')).toEqual(['Burna Boy']);
  });

  it('shows a mini dropped on Done there before the server has answered', async () => {
    await showPage([NOB]);
    change.mockReturnValueOnce(new Promise(() => undefined));

    await drop('workbench-card', 0, 'done');

    expect(cardsIn('done')).toEqual(['Nob']);
    expect(cardsIn('primed')).toEqual([]);
  });

  it('keeps showing a mini moved to Done until the workbench is left', async () => {
    await showPage([NOB]);

    await drop('workbench-card', 0, 'done');
    const afterMoving = cardsIn('done');
    await showPage(stored);

    expect(afterMoving).toEqual(['Nob']);
    expect(byTestId('workbench-card')).toHaveLength(0);
  });

  it('puts a mini moved out of Done back on the workbench', async () => {
    await showPage([NOB]);
    await drop('workbench-card', 0, 'done');

    await drop('workbench-card', 0, 'painted');

    expect(change).toHaveBeenLastCalledWith(['n1'], { status: 'painted', workbench: 'put-on' });
    expect(cardsIn('painted')).toEqual(['Nob']);
  });

  it('takes a mini off the workbench when it is dropped on the place for that', async () => {
    await showPage([DREAD, NOB]);

    await drop('workbench-card', 1, 'off');

    expect(change).toHaveBeenCalledWith(['n1'], { workbench: 'take-off' });
    expect(cardsIn('primed')).toEqual([]);
    expect(cardsIn('built')).toEqual(['Deff Dread']);
  });

  it('takes a mini off the workbench before the server has answered', async () => {
    await showPage([DREAD, NOB]);
    change.mockReturnValueOnce(new Promise(() => undefined));

    await drop('workbench-card', 1, 'off');

    expect(cardsIn('primed')).toEqual([]);
    expect(cardsIn('built')).toEqual(['Deff Dread']);
  });

  it('puts a mini back on the workbench when taking it off was not saved', async () => {
    await showPage([DREAD]);
    change.mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));

    await drop('workbench-card', 0, 'off');

    expect(cardsIn('built')).toEqual(['Deff Dread']);
    expect(textOf('workbench-save-error')).toBe("Your change was not saved. Can't reach the server.");
  });

  it('shows the place that takes minis off the workbench only while a card is dragged', async () => {
    await showPage([DREAD]);
    const zone = byTestId('workbench-take-off')[0];
    const card = fixture.debugElement.query(By.css('[data-testid="workbench-card"]'));
    const atRest = zone?.style.visibility;

    card.triggerEventHandler('cdkDragStarted');
    await fixture.whenStable();
    const whileDragging = zone?.style.visibility;
    card.triggerEventHandler('cdkDragEnded');
    await fixture.whenStable();

    expect([atRest, whileDragging, zone?.style.visibility]).toEqual(['hidden', 'visible', 'hidden']);
    expect(zone?.textContent?.trim()).toBe('Take off the workbench');
  });

  it('opens a mini from its name', async () => {
    await showPage([DREAD]);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    byTestId('workbench-card-name')[0]?.click();

    expect(navigate).toHaveBeenCalledWith(['/hoard/minis', 'd1'], { queryParams: { from: 'workbench' } });
  });

  it('shows only the minis whose name or box contains the search text', async () => {
    await showPage([DREAD, ...BURNAS, mini('s1', 'Spanner', 'built', { boxId: 'burnas' })]);

    await search('burna');

    expect(cardsIn('built')).toEqual(['Burna Boy ×3', 'Spanner']);
    expect(counts()).toEqual(['4', '0', '0', '0']);
  });

  it('shows only the minis of the chosen faction and of the factions that are part of it', async () => {
    await showPage([NOB, mini('i1', 'Intercessor', 'primed', { factionIds: [DARK_ANGELS] })]);
    const all = cardsIn('primed');

    byTestId('workbench-filter-faction')[0]?.click();
    await fixture.whenStable();
    const options = [...document.querySelectorAll<HTMLElement>('[data-testid="workbench-filter-option"]')];
    const marines = options.find((option) => option.textContent?.includes('Space Marines'))?.querySelector('label');
    marines?.click();
    await fixture.whenStable();

    expect(all).toEqual(['Intercessor', 'Nob']);
    expect(cardsIn('primed')).toEqual(['Intercessor']);
  });

  it('says that no mini matches when the search finds none, and resets the search', async () => {
    await showPage([DREAD]);

    await search('grot');
    const said = textOf('workbench-no-results');
    byTestId('workbench-filter-reset')[0]?.click();
    await fixture.whenStable();

    expect(said).toBe('No minis match "grot".');
    expect(cardsIn('built')).toEqual(['Deff Dread']);
  });

  it('says that the change was not saved and shows the mini in its column again when saving fails', async () => {
    await showPage([DREAD]);
    change.mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));

    await drop('workbench-card', 0, 'primed');

    const error = byTestId('workbench-save-error')[0];
    expect(error?.textContent?.trim()).toBe("Your change was not saved. Can't reach the server.");
    expect(error?.getAttribute('role')).toBe('alert');
    expect(cardsIn('built')).toEqual(['Deff Dread']);
  });

  it("says that the workbench can't be loaded when loading it fails", async () => {
    await showPage([DREAD], () => Promise.reject(new Error('offline')));

    expect(textOf('workbench-error')).toBe("Can't load your workbench right now. Try again in a moment.");
    expect(byTestId('workbench-column')).toHaveLength(0);
  });

  it('tells screen readers the status and count of each column', async () => {
    await showPage(BURNAS);

    expect(column('built')?.getAttribute('role') ?? column('built')?.tagName).toMatch(/region|SECTION/);
    expect(column('built')?.getAttribute('aria-label')).toBe('Built, 3 minis');
  });
});
