import type { CatalogKit } from '@greyhoarder/domain/catalog';
import type { CatalogKitQueries } from '../../ports/catalog-kit-queries.js';
import { MinisService } from './minis.service.js';
import { partialFake } from '../../../../shared/testing/partial-fake.js';

/** A box of Boyz released in that year, whose slot builds Boys. */
const boyz = (year: number): CatalogKit => ({
  id: `games-workshop/orks/boyz-${year}`,
  manufacturer: 'games-workshop',
  name: 'Boyz',
  factionIds: ['warhammer-40000/orks'],
  releases: [{ year }],
  minis: 10,
  isDraft: false,
  contains: [],
  variants: [{ name: 'Boyz', slots: [{ count: 10, buildsAs: ['Boy'], parts: ['Slugga'], factionIds: [] }] }],
});

/** A catalog with a box of Boyz for each of that many years, so a search finds as many Boys. */
const catalogWithBoyzOf = (years: number): CatalogKitQueries =>
  partialFake<CatalogKitQueries>({
    searchFactions: () => Promise.resolve([]),
    searchKitsByMini: () =>
      Promise.resolve(
        Array.from({ length: years }, (_, index) => ({ entry: boyz(1970 + index), version: 1, isRemoved: false })),
      ),
    findFactionNames: () => Promise.resolve(new Map()),
    findSystemNames: () => Promise.resolve(new Map()),
  });

describe('Minis service', () => {
  it('finds a mini once per kit it comes from, the newest kit first', async () => {
    const catalog = partialFake<CatalogKitQueries>({
      searchFactions: () => Promise.resolve([]),
      searchKitsByMini: () =>
        Promise.resolve([
          { entry: boyz(2008), version: 1, isRemoved: false },
          { entry: boyz(2026), version: 2, isRemoved: false },
        ]),
      findFactionNames: () => Promise.resolve(new Map([['warhammer-40000/orks', 'Orks']])),
      findSystemNames: () => Promise.resolve(new Map()),
    });

    const service = new MinisService(catalog);

    const { minis } = await service.search('boy');

    expect(minis.map((mini) => [mini.name, mini.kit.year, mini.kit.version])).toEqual([
      ['Boy', 2026, 2],
      ['Boy', 2008, 1],
    ]);
  });

  it('tells that more minis match than it returns', async () => {
    const service = new MinisService(catalogWithBoyzOf(51));

    const result = await service.search('boy');

    expect(result.minis).toHaveLength(50);
    expect(result.hasMore).toBe(true);
  });

  it('does not tell of more minis when it returns every match', async () => {
    const service = new MinisService(catalogWithBoyzOf(50));

    const result = await service.search('boy');

    expect(result.minis).toHaveLength(50);
    expect(result.hasMore).toBe(false);
  });
});
