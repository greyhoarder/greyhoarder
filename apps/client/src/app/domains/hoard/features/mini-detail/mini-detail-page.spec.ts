import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import type { Box, Mini, Part, Photo } from '@greyhoarder/domain/hoard';
import { HttpCatalogFactionsAdapter, HttpCatalogPartsAdapter, HttpKitsAdapter } from '../../../catalog/api';
import { HttpBoxesAdapter } from '../../infrastructure/http-boxes-adapter';
import { HttpMinisAdapter } from '../../infrastructure/http-minis-adapter';
import { HttpPartsAdapter } from '../../infrastructure/http-parts-adapter';
import type { ChangedMinis } from '../../models/changed-minis';
import { PhotoImage } from '../../util/photo-image';
import { MiniDetailPage } from './mini-detail-page';
import { SaveFailures } from '../../../../shared/save-failures/save-failures';

const ORKS = 'warhammer-40000/orks';

const LOOTAS_BOX: Box = {
  id: 'b1',
  name: 'Lootas / Burna Boyz (2008)',
  kit: { id: 'games-workshop/orks/lootas-2008', version: 1, name: 'Lootas / Burna Boyz (2008)' },
  factionIds: [ORKS],
  tags: [],
  addedOn: '2026-10-25',
  number: 1,
};

const slot = (count: number, buildsAs: string[], parts: string[]) => ({
  count,
  buildsAs,
  parts,
  factionIds: [],
});

const LOOTAS_KIT = {
  id: 'games-workshop/orks/lootas-2008',
  version: 1,
  manufacturer: 'games-workshop',
  name: 'Lootas',
  factionIds: [ORKS],
  releases: [{ year: 2008 }],
  minis: 5,
  isDraft: true,
  contains: [],
  variants: [
    {
      name: 'Lootas',
      slots: [slot(4, ['Loota'], ['Deffgun']), slot(1, ['Spanner'], ['Big Shoota', 'Rokkit Launcha'])],
    },
    {
      name: 'Burna Boyz',
      slots: [slot(4, ['Burna Boy'], ['Burna']), slot(1, ['Spanner'], ['Big Shoota', 'Rokkit Launcha'])],
    },
  ],
};

const PARTS: Part[] = [{ id: 'deffgun', name: 'Deffgun', aliases: [] }];

const mini = (id: string, overrides: Partial<Mini> = {}): Mini => ({
  id,
  name: 'Lootas / Burna Boyz',
  factionIds: [ORKS],
  status: 'sprue',
  parts: [],
  sprueName: 'Lootas / Burna Boyz',
  boxId: LOOTAS_BOX.id,
  isOnWorkbench: false,
  ...overrides,
});

/** Four alike minis on the sprue, one row. */
const ON_THE_SPRUE = ['m1', 'm2', 'm3', 'm4'].map((id) => mini(id));

/** Two alike Lootas, built. */
const BUILT = ['m1', 'm2'].map((id) =>
  mini(id, { name: 'Loota', status: 'built', parts: [{ partId: 'deffgun', isSwappable: false }] }),
);

describe('Mini page', () => {
  let fixture: ComponentFixture<MiniDetailPage>;
  let update: ReturnType<typeof vi.fn>;
  let list: ReturnType<typeof vi.fn>;
  let listParts: ReturnType<typeof vi.fn>;
  let setPhoto: ReturnType<typeof vi.fn>;
  let deleteMinis: ReturnType<typeof vi.fn>;

  // jsdom has no object URLs; the photo picker shows its preview through one.
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  /** A fresh page for the mini with this id, whose hoard holds what `loadMinis` answers. */
  function showMini(
    id: string,
    loadMinis: () => Promise<readonly Mini[]> = () => Promise.resolve(ON_THE_SPRUE),
    saves: () => Promise<ChangedMinis> = () => Promise.resolve({ minis: [], ownFactionNames: new Map() }),
    savesPhoto: () => Promise<Mini> = () => Promise.reject(new Error('No photo expected.')),
  ): void {
    update = vi.fn(saves);
    setPhoto = vi.fn(savesPhoto);
    deleteMinis = vi.fn(async () => ({ emptiedBoxIds: [], minis: [] }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: HttpBoxesAdapter,
          useValue: { list: vi.fn(async () => ({ boxes: [LOOTAS_BOX], factionNames: new Map() })) },
        },
        {
          provide: HttpMinisAdapter,
          useValue: {
            list: (list = vi.fn(async () => ({
              minis: await loadMinis(),
              factionNames: new Map([[ORKS, 'Orks']]),
              systemNames: new Map(),
            }))),
            update,
            setPhoto,
            delete: deleteMinis,
          },
        },
        // Browsers make photos smaller with a canvas, which the tests have not.
        { provide: PhotoImage, useValue: { resize: vi.fn(async (file: Blob) => file) } },
        { provide: HttpPartsAdapter, useValue: { list: (listParts = vi.fn(async () => PARTS)) } },
        {
          provide: HttpKitsAdapter,
          useValue: {
            find: vi.fn(async () => ({
              kits: [LOOTAS_KIT],
              containedKits: new Map(),
              factionNames: new Map(),
            })),
          },
        },
        { provide: HttpCatalogPartsAdapter, useValue: { rangeParts: vi.fn(async () => []) } },
        {
          provide: HttpCatalogFactionsAdapter,
          useValue: {
            search: vi.fn(async () => [
              {
                id: 'warhammer-40000/space-marines',
                name: 'Space Marines',
                systemName: 'Warhammer 40,000',
              },
            ]),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(MiniDetailPage);
    fixture.componentRef.setInput('id', id);
  }

  const all = (testId: string): HTMLElement[] => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`),
  ];

  const textsOf = (testId: string): string[] =>
    all(testId).map((element) => element.textContent?.replace(/\s+/g, ' ').trim() ?? '');

  const nameTile = (name: string) =>
    all('mini-build-as').find(
      (tile) => tile.querySelector('[data-testid="mini-build-as-name"]')?.textContent?.trim() === name,
    );

  const partNames = () => textsOf('mini-part-name');

  async function click(element: HTMLElement | undefined): Promise<void> {
    element?.click();
    await fixture.whenStable();
  }

  /** Opens "+ Faction" and types into its search, which opens in a popover outside the page. */
  async function searchFactions(text: string): Promise<void> {
    await click(all('mini-add-faction')[0]);
    const field = document.querySelector<HTMLInputElement>('[data-testid="mini-faction-search"]');

    if (field) {
      field.value = text;
      field.dispatchEvent(new Event('input'));
    }

    await fixture.whenStable();
  }

  const inPopover = (testId: string): HTMLElement | undefined =>
    document.querySelector<HTMLElement>(`[data-testid="${testId}"]`) ?? undefined;

  const statusChip = (status: string): HTMLElement | undefined =>
    all('mini-status').find((chip) => chip.dataset['status'] === status);

  /** In the overlay of a dialog or popover, outside the page. */
  const inDocument = (testId: string): HTMLElement | undefined =>
    document.querySelector<HTMLElement>(`[data-testid="${testId}"]`) ?? undefined;

  const textsInDocument = (testId: string): string[] =>
    [...document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)].map(
      (element) => element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );

  /** Opens the photo picker from the tile, chooses the file from the device and saves it. */
  async function choosePhoto(file: File): Promise<void> {
    await click(all('mini-photo-add')[0] ?? all('mini-photo-change')[0]);
    const input = inDocument('mini-photo-input') as HTMLInputElement | undefined;

    if (input) {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
    }

    await fixture.whenStable();
    await click(inDocument('mini-photo-save'));
  }

  /** An image pasted onto the element, as Ctrl+V does. */
  function paste(target: EventTarget, file: File): void {
    const event = new Event('paste', { bubbles: true });
    Object.defineProperty(event, 'clipboardData', { value: { files: [file] } });
    target.dispatchEvent(event);
  }

  const photoSource = (): string | null | undefined => all('mini-photo')[0]?.querySelector('img')?.getAttribute('src');

  const PHOTO: Photo = { id: 'p1', type: 'png', addedAt: '2026-11-09T10:00:00.000Z' };

  it('saves a chosen photo and shows it', async () => {
    const [loota] = BUILT;
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      undefined,
      async () => ({ ...(loota as Mini), photo: PHOTO }),
    );
    await fixture.whenStable();
    const file = new File(['png'], 'loota.png', { type: 'image/png' });

    await choosePhoto(file);

    expect(setPhoto).toHaveBeenCalledWith('m1', file);
    expect(photoSource()).toBe('/api/hoard/minis/m1/photo?v=p1');
  });

  it('says that an image is needed for a file that is no JPEG, PNG or WebP image', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();

    await choosePhoto(new File(['gif'], 'loota.gif', { type: 'image/gif' }));

    expect(textsInDocument('mini-photo-error')).toEqual(['Choose an image.']);
    expect(setPhoto).not.toHaveBeenCalled();
  });

  it("says that the photo can't be saved right now and keeps the one it had", async () => {
    const withPhoto = BUILT.map((built) => ({ ...built, photo: PHOTO }));
    showMini(
      'm1',
      () => Promise.resolve(withPhoto),
      undefined,
      () => Promise.reject(new HttpErrorResponse({ status: 0 })),
    );
    await fixture.whenStable();

    await choosePhoto(new File(['jpeg'], 'loota.jpg', { type: 'image/jpeg' }));

    expect(textsInDocument('mini-photo-error')).toEqual(["Can't save the photo. Can't reach the server."]);
    expect(photoSource()).toBe('/api/hoard/minis/m1/photo?v=p1');
  });

  it('opens the photo picker with an image pasted on the page', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();

    paste(document.body, new File(['png'], 'pasted.png', { type: 'image/png' }));
    await fixture.whenStable();

    expect(inDocument('mini-photo-picker')).toBeDefined();
    expect(inDocument('mini-photo-preview')).toBeDefined();
  });

  it('keeps the photo picker closed for an image pasted into a text field', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();
    const notes = (fixture.nativeElement as HTMLElement).querySelector('textarea');

    paste(notes ?? document.body, new File(['png'], 'pasted.png', { type: 'image/png' }));
    await fixture.whenStable();

    expect(notes).not.toBeNull();
    expect(inDocument('mini-photo-picker')).toBeUndefined();
  });

  it('deletes the mini after asking in a dialog', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await click(all('mini-menu')[0]);
    await click(inDocument('mini-delete'));
    await click(inDocument('mini-delete-confirm'));

    expect(deleteMinis).toHaveBeenCalledWith(['m1']);
    expect(navigate).toHaveBeenCalledWith(['/hoard/boxes', LOOTAS_BOX.id], expect.anything());
  });

  it('says why the mini was not deleted and stays on its page', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    deleteMinis.mockRejectedValue(new HttpErrorResponse({ status: 0 }));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await click(all('mini-menu')[0]);
    await click(inDocument('mini-delete'));
    await click(inDocument('mini-delete-confirm'));

    expect(inDocument('mini-delete-error')?.textContent?.trim()).toBe("Can't delete the mini. Can't reach the server.");
    expect(navigate).not.toHaveBeenCalled();
  });

  it('changes the status of a built mini at once', async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      async () => ({ minis: [{ ...BUILT[0], status: 'primed' } as Mini], ownFactionNames: new Map() }),
    );
    await fixture.whenStable();

    await click(statusChip('primed'));

    expect(update).toHaveBeenCalledWith(['m1'], { status: 'primed' });
    expect(textsOf('mini-status-badge')).toEqual(['Primed']);
  });

  it('offers no status control for a mini on the sprue', async () => {
    showMini('m1');

    await fixture.whenStable();

    expect(all('mini-status')).toHaveLength(0);
  });

  it('offers no status control for a gone mini', async () => {
    showMini('sold', () =>
      Promise.resolve([mini('sold', { status: 'built', departure: { reason: 'sold', on: '2026-10-20' } })]),
    );

    await fixture.whenStable();

    expect(all('mini-status')).toHaveLength(0);
  });

  it('shows the stored status again when saving it fails', async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () => Promise.reject(new HttpErrorResponse({ status: 0 })),
    );
    await fixture.whenStable();

    await click(statusChip('primed'));

    expect(textsOf('mini-save-error')).toEqual(["Your change was not saved. Can't reach the server."]);
    expect(statusChip('built')?.getAttribute('aria-checked')).toBe('true');
  });

  it('says the name of the minis as the title until a name is chosen', async () => {
    showMini('m1');
    await fixture.whenStable();
    const before = textsOf('mini-name');

    await click(nameTile('Loota'));

    expect([before, textsOf('mini-name')]).toEqual([['Lootas or Burna Boyz'], ['Loota']]);
  });

  it('names the browser tab after the minis', async () => {
    showMini('m1');

    await fixture.whenStable();

    expect(TestBed.inject(Title).getTitle()).toBe('Lootas or Burna Boyz · Greyhoarder');
  });

  it('shows the factions of the minis', async () => {
    showMini('m1');

    await fixture.whenStable();

    expect(textsOf('mini-faction')).toEqual(['Orks']);
  });

  it('names the status of the minis', async () => {
    showMini('m1', () => Promise.resolve(BUILT));

    await fixture.whenStable();

    expect(textsOf('mini-status-badge')).toEqual(['Built']);
  });

  it('shows a tile for every name suggested for the minis with how many are left in the box', async () => {
    showMini('m1');

    await fixture.whenStable();

    const tiles = all('mini-build-as').map((tile) => [
      tile.querySelector('[data-testid="mini-build-as-name"]')?.textContent?.trim(),
      tile.querySelector('[data-testid="mini-name-left"]')?.textContent?.trim(),
    ]);

    expect(tiles).toEqual([
      ['Loota', '4 left in this box'],
      ['Burna Boy', '4 left in this box'],
    ]);
  });

  it("offers a mini without a box what its kit's slot can build it as", async () => {
    const loose: Mini = {
      id: 'l1',
      name: 'Big Loota',
      factionIds: [ORKS],
      status: 'built',
      parts: [],
      sprueName: 'Loota',
      kit: { id: LOOTAS_KIT.id, version: 1, name: 'Lootas / Burna Boyz (2008)' },
      isOnWorkbench: false,
    };

    showMini('l1', () => Promise.resolve([loose]));

    await fixture.whenStable();

    const tiles = all('mini-build-as').map((tile) => [
      tile.querySelector('[data-testid="mini-build-as-name"]')?.textContent?.trim(),
      tile.querySelector('[data-testid="mini-name-left"]'),
      tile.getAttribute('aria-pressed'),
    ]);

    expect(tiles).toEqual([['Loota', null, 'false']]);
    expect(fixture.nativeElement.textContent).toContain('Suggested by Lootas or Burna Boyz (2008)');
  });

  it('preselects the parts for the chosen name', async () => {
    showMini('m1');
    await fixture.whenStable();

    await click(nameTile('Loota'));

    expect(partNames()).toEqual(['Deffgun']);
  });

  it('keeps the parts the user changed when another name is chosen', async () => {
    showMini('m1');
    await fixture.whenStable();
    await click(nameTile('Loota'));
    await click(all('mini-part-remove')[0]);

    await click(nameTile('Burna Boy'));

    expect(partNames()).toEqual([]);
  });

  it("adds a part chosen in the picker to the minis' parts", async () => {
    showMini('m1');
    await fixture.whenStable();
    await click(all('mini-add-part')[0]);

    await click(all('mini-part-option').find((option) => option.textContent?.includes('Deffgun')));

    expect(partNames()).toEqual(['Deffgun']);
  });

  it('builds only this mini with what was chosen, its alike minis stay on the sprue', async () => {
    showMini('m3');
    await fixture.whenStable();
    await click(nameTile('Loota'));

    await click(all('mini-build')[0]);

    expect(update).toHaveBeenCalledWith(
      ['m3'],
      expect.objectContaining({
        name: 'Loota',
        status: 'built',
        parts: [{ partId: 'deffgun', isSwappable: false }],
        isOnWorkbench: true,
      }),
    );
  });

  it('says that nothing is saved until the minis are built', async () => {
    showMini('m1');

    await fixture.whenStable();

    expect(textsOf('mini-save-note')).toEqual(['Nothing is saved until you build it']);
  });

  it('saves a change past the sprue for this mini only', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();

    await click(all('mini-workbench')[0]);

    expect(update).toHaveBeenCalledWith(['m1'], { isOnWorkbench: true });
  });

  it('gives a built mini a faction found by the search', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();
    await searchFactions('space');

    await click(inPopover('mini-faction-result'));

    expect(update).toHaveBeenCalledWith(['m1'], {
      factions: [{ id: ORKS }, { id: 'warhammer-40000/space-marines' }],
    });
  });

  it("gives a built mini a new faction of the user's own", async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () =>
        Promise.resolve({
          minis: BUILT.map((stored) => ({ ...stored, factionIds: [ORKS, 'own/crimson-wolves'] })),
          ownFactionNames: new Map([['own/crimson-wolves', 'Crimson Wolves']]),
        }),
    );
    await fixture.whenStable();
    await searchFactions('Crimson Wolves');

    await click(inPopover('mini-faction-create'));

    expect(update).toHaveBeenCalledWith(['m1'], {
      factions: [{ id: ORKS }, { name: 'Crimson Wolves' }],
    });
    expect(textsOf('mini-faction')).toEqual(['Orks', 'Crimson Wolves · own']);
  });

  it("builds a mini with a new faction of the user's own", async () => {
    showMini('m1');
    await fixture.whenStable();
    await click(nameTile('Loota'));
    await searchFactions('Crimson Wolves');
    await click(inPopover('mini-faction-create'));
    expect(textsOf('mini-faction')).toEqual(['Orks', 'Crimson Wolves · own']);
    expect(update).not.toHaveBeenCalled();

    await click(all('mini-build')[0]);

    expect(update).toHaveBeenCalledWith(
      ['m1'],
      expect.objectContaining({ factions: [{ id: ORKS }, { name: 'Crimson Wolves' }] }),
    );
  });

  it('loads the vocabulary anew after a change of parts', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    await fixture.whenStable();

    await click(all('mini-part-remove')[0]);

    expect(listParts).toHaveBeenCalledTimes(2);
  });

  it('shows what the server stored after a change without loading the hoard again', async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () =>
        Promise.resolve({
          minis: BUILT.map((stored) => ({ ...stored, isOnWorkbench: true })),
          ownFactionNames: new Map(),
        }),
    );
    await fixture.whenStable();

    await click(all('mini-workbench')[0]);

    expect(all('mini-workbench')[0]?.getAttribute('aria-pressed')).toBe('true');
    expect(list).toHaveBeenCalledOnce();
  });

  it("says that a change can't be saved when the server does not answer", async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () => Promise.reject(new Error('offline')),
    );
    await fixture.whenStable();

    await click(all('mini-workbench')[0]);

    expect(all('mini-save-error')).toHaveLength(1);
  });

  it('says on the next page that the change to the mini was not saved', async () => {
    let failSaving: () => void = () => undefined;
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () => new Promise((_, reject) => (failSaving = () => reject(new HttpErrorResponse({ status: 0 })))),
    );
    await fixture.whenStable();
    await click(statusChip('primed'));

    // The router takes the page away.
    fixture.destroy();
    failSaving();

    await vi.waitFor(() =>
      expect(TestBed.inject(SaveFailures).all()).toEqual([
        { what: "Can't save the changes to “Loota”.", reason: "Can't reach the server." },
      ]),
    );
  });

  it('says which mini was not saved when the user went on to another mini', async () => {
    let failSaving: () => void = () => undefined;
    showMini(
      'm1',
      () => Promise.resolve([...BUILT, mini('m5', { name: 'Burna Boy', status: 'built' })]),
      () => new Promise((_, reject) => (failSaving = () => reject(new HttpErrorResponse({ status: 0 })))),
    );
    await fixture.whenStable();
    await click(statusChip('primed'));

    fixture.componentRef.setInput('id', 'm5');
    await fixture.whenStable();
    failSaving();

    await vi.waitFor(() =>
      expect(TestBed.inject(SaveFailures).all()).toEqual([
        { what: "Can't save the changes to “Loota”.", reason: "Can't reach the server." },
      ]),
    );
    await fixture.whenStable();
    expect(all('mini-save-error')).toHaveLength(0);
  });

  it("shows a part the user added even when it can't be saved", async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () => Promise.reject(new Error('offline')),
    );
    await fixture.whenStable();
    await click(all('mini-add-part')[0]);

    await click(all('mini-part-option').find((option) => option.textContent?.includes('Burna')));

    expect(partNames()).toEqual(['Deffgun', 'Burna']);
    expect(all('mini-save-error')).toHaveLength(1);
  });

  it("shows a faction the user added even when it can't be saved", async () => {
    showMini(
      'm1',
      () => Promise.resolve(BUILT),
      () => Promise.reject(new Error('offline')),
    );
    await fixture.whenStable();
    await searchFactions('space');

    await click(inPopover('mini-faction-result'));

    expect(textsOf('mini-faction')).toEqual(['Orks', 'Space Marines']);
    expect(all('mini-save-error')).toHaveLength(1);
  });

  it('leads back to the box when opened from it', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    fixture.componentRef.setInput('from', 'box');

    await fixture.whenStable();

    const back = all('mini-back')[0];
    expect([back?.textContent?.trim(), back?.getAttribute('href')]).toEqual(['Box', '/hoard/boxes/b1']);
  });

  it('leads back to the workbench when opened from it', async () => {
    showMini('m1', () => Promise.resolve(BUILT));
    fixture.componentRef.setInput('from', 'workbench');

    await fixture.whenStable();

    const back = all('mini-back')[0];
    expect([back?.textContent?.trim(), back?.getAttribute('href')]).toEqual(['Workbench', '/workbench']);
  });

  it('leads back to the hoard when opened from anywhere else', async () => {
    showMini('m1', () => Promise.resolve(BUILT));

    await fixture.whenStable();

    const back = all('mini-back')[0];
    expect([back?.textContent?.trim(), back?.getAttribute('href')]).toEqual(['Hoard', '/hoard/minis']);
  });

  it('shows placeholders while the hoard loads', () => {
    showMini('m1', () => new Promise(() => undefined));

    fixture.detectChanges();

    expect(all('mini-loading')).toHaveLength(1);
  });

  it("says that the mini isn't in the hoard when there is no mini with its id", async () => {
    showMini('unknown');

    await fixture.whenStable();

    expect(all('mini-not-found')).toHaveLength(1);
  });

  it("says that the mini can't be loaded when the hoard does not load", async () => {
    showMini('m1', () => Promise.reject(new Error('offline')));

    await fixture.whenStable();

    expect(all('mini-error')).toHaveLength(1);
  });
});
