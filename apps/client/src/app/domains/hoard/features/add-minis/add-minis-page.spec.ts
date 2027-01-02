import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Box, Mini } from '@greyhoarder/domain/hoard';
import {
  type CatalogMini,
  type CatalogMiniSearchResult,
  HttpCatalogMinisAdapter,
  HttpCatalogPartsAdapter,
} from '../../../catalog/api';
import { HttpBoxesAdapter } from '../../infrastructure/http-boxes-adapter';
import { HttpMinisAdapter } from '../../infrastructure/http-minis-adapter';
import { HttpPartsAdapter } from '../../infrastructure/http-parts-adapter';
import { AddMinisPage } from './add-minis-page';

const catalogMini = (name: string): CatalogMini => ({
  name,
  factionId: 'warhammer-40000/orks',
  parts: [],
  kit: { id: 'boyz-2026', version: 1, name: 'Boyz', year: 2026, isDraft: false },
});

const BOYZ_2026 = { id: 'boyz-2026', version: 1, name: 'Boyz (2026)' };

const BOYZ_BOX: Box = {
  id: 'box',
  name: 'Boyz',
  kit: BOYZ_2026,
  factionIds: ['warhammer-40000/orks'],
  tags: [],
  addedOn: '2026-10-24',
  number: 1,
};

/** A built Boy of the Orks in the hoard, without a box and kit unless given. */
const ownedBoy = (id: string, overrides: Partial<Mini> = {}): Mini => ({
  id,
  name: 'Boy',
  factionIds: ['warhammer-40000/orks'],
  status: 'built',
  parts: [],
  isOnWorkbench: false,
  ...overrides,
});

const found = (minis: readonly CatalogMini[], hasMore = false): CatalogMiniSearchResult => ({
  minis,
  factionNames: new Map([['warhammer-40000/orks', 'Orks']]),
  systemNames: new Map([['warhammer-40000/orks', 'Warhammer 40,000']]),
  hasMore,
});

describe('Add minis page', () => {
  let fixture: ComponentFixture<AddMinisPage>;
  let search: ReturnType<typeof vi.fn<HttpCatalogMinisAdapter['search']>>;
  let addMinis: ReturnType<typeof vi.fn<HttpMinisAdapter['add']>>;
  let listMinis: ReturnType<typeof vi.fn<HttpMinisAdapter['list']>>;
  let listBoxes: ReturnType<typeof vi.fn<HttpBoxesAdapter['list']>>;

  beforeEach(async () => {
    search = vi.fn<HttpCatalogMinisAdapter['search']>(async () => found([]));
    addMinis = vi.fn<HttpMinisAdapter['add']>(async () => []);
    listMinis = vi.fn<HttpMinisAdapter['list']>(async () => ({
      minis: [],
      factionNames: new Map(),
      systemNames: new Map(),
      partOf: new Map(),
    }));
    listBoxes = vi.fn<HttpBoxesAdapter['list']>(async () => ({ boxes: [], factionNames: new Map() }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HttpCatalogMinisAdapter, useValue: { search } },
        { provide: HttpCatalogPartsAdapter, useValue: { rangeParts: vi.fn(async () => []) } },
        { provide: HttpMinisAdapter, useValue: { list: listMinis, add: addMinis } },
        { provide: HttpBoxesAdapter, useValue: { list: listBoxes } },
        { provide: HttpPartsAdapter, useValue: { list: vi.fn(async () => []) } },
      ],
    });
    fixture = TestBed.createComponent(AddMinisPage);
    await fixture.whenStable();
  });

  const byTestId = (testId: string): HTMLElement[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

  const searchFor = async (text: string): Promise<void> => {
    const field = byTestId('add-minis-search')[0] as HTMLInputElement;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  /** Opens the card of the Boy found for "boy". */
  const openBoy = async (): Promise<void> => {
    search.mockResolvedValue(found([catalogMini('Boy')]));
    await searchFor('boy');
    byTestId('add-minis-mini')[0]?.click();
    await fixture.whenStable();
  };

  /**
   * Opens the page with these minis and the box of Boyz (2026) in the hoard and searches for the Boys
   * of two kits, which the catalog has in the given version.
   */
  const findBoysOwning = async (minis: readonly Mini[], version = 1): Promise<void> => {
    listMinis.mockResolvedValue({ minis, factionNames: new Map(), systemNames: new Map(), partOf: new Map() });
    listBoxes.mockResolvedValue({ boxes: [BOYZ_BOX], factionNames: new Map() });
    search.mockResolvedValue(
      found([
        { ...catalogMini('Boy'), kit: { id: 'boyz-2026', version, name: 'Boyz', year: 2026, isDraft: false } },
        { ...catalogMini('Boy'), kit: { id: 'boyz-2021', version, name: 'Boyz', year: 2021, isDraft: false } },
      ]),
    );
    fixture = TestBed.createComponent(AddMinisPage);
    await searchFor('boy');
  };

  /** What each card says about the minis in the hoard, by the kit it names. */
  const ownedByKit = (): Record<string, string | undefined> =>
    Object.fromEntries(
      byTestId('add-minis-mini').map((card) => {
        const textOf = (testId: string) => card.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

        return [textOf('add-minis-mini-kits'), textOf('add-minis-mini-owned')];
      }),
    );

  it('says what to search for while the search is empty', () => {
    expect(byTestId('add-minis-hint')[0]?.textContent?.trim()).toBe(
      'Search the catalog for a mini by its name, the kit it comes in or its faction.',
    );
  });

  it('shows the catalog minis found for the search', async () => {
    search.mockResolvedValue(found([catalogMini('Boy'), catalogMini('Burna Boy')]));

    await searchFor('boy');

    expect(byTestId('add-minis-mini-name').map((name) => name.textContent?.trim())).toEqual(['Boy', 'Burna Boy']);
  });

  it('says that nothing matches when the search finds no minis', async () => {
    await searchFor('xyz');

    expect(byTestId('add-minis-no-results')[0]?.textContent?.trim()).toBe('No minis match "xyz".');
  });

  it('says that there are more minis when the search finds more than it shows', async () => {
    const boys = Array.from({ length: 50 }, (_, index) => catalogMini(`Boy ${index}`));
    search.mockResolvedValueOnce(found(boys));

    await searchFor('boy');

    expect(byTestId('add-minis-more-matches')).toEqual([]);

    search.mockResolvedValueOnce(found(boys, true));

    await searchFor('bo');

    expect(byTestId('add-minis-more-matches')[0]?.textContent?.trim()).toBe(
      'Only the first 50 minis are shown. Type more to find the others.',
    );
  });

  it('keeps only one card open at a time', async () => {
    search.mockResolvedValue(found([catalogMini('Boy'), catalogMini('Burna Boy')]));
    await searchFor('boy');

    byTestId('add-minis-mini')[0]?.click();
    await fixture.whenStable();
    byTestId('add-minis-mini')[1]?.click();
    await fixture.whenStable();

    expect(byTestId('add-minis-mini').map((card) => card.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
  });

  it('closes the card and adds nothing when the user cancels', async () => {
    await openBoy();

    byTestId('add-minis-cancel')[0]?.click();
    await fixture.whenStable();

    expect(byTestId('add-minis-mini')[0]?.getAttribute('aria-expanded')).toBe('false');
    expect(byTestId('add-minis-submit')).toHaveLength(0);
    expect(addMinis).not.toHaveBeenCalled();
  });

  it('moves the focus to the header of the card when the user cancels', async () => {
    await openBoy();
    byTestId('add-minis-cancel')[0]?.focus();

    byTestId('add-minis-cancel')[0]?.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(byTestId('add-minis-mini')[0]);
  });

  it('counts the minis of a box only for the kit of that box', async () => {
    const minis = [ownedBoy('1', { boxId: 'box' }), ownedBoy('2', { boxId: 'box' })];

    await findBoysOwning(minis);

    expect(ownedByKit()).toEqual({ 'From Boyz · 2026': '2 in your hoard', 'From Boyz · 2021': undefined });
  });

  it('counts minis without a box only for the kit they were added from', async () => {
    const minis = [ownedBoy('1', { kit: BOYZ_2026 }), ownedBoy('2', { kit: BOYZ_2026 })];

    await findBoysOwning(minis);

    expect(ownedByKit()).toEqual({ 'From Boyz · 2026': '2 in your hoard', 'From Boyz · 2021': undefined });
  });

  it('counts minis from an older version of the kit', async () => {
    const minis = [ownedBoy('1', { boxId: 'box' }), ownedBoy('2', { kit: BOYZ_2026 })];

    await findBoysOwning(minis, 2);

    expect(ownedByKit()).toMatchObject({ 'From Boyz · 2026': '2 in your hoard' });
  });

  it('does not count minis without a kit', async () => {
    await findBoysOwning([ownedBoy('1')]);

    expect(ownedByKit()).toEqual({ 'From Boyz · 2026': undefined, 'From Boyz · 2021': undefined });
  });

  it('does not count minis that are gone', async () => {
    const minis = [
      ownedBoy('1', { boxId: 'box' }),
      ownedBoy('2', { boxId: 'box', departure: { reason: 'sold', on: '2026-10-20' } }),
    ];

    await findBoysOwning(minis);

    expect(ownedByKit()).toMatchObject({ 'From Boyz · 2026': '1 in your hoard' });
  });
});
