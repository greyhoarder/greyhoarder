import type { CatalogKit } from '@greyhoarder/domain/catalog';
import type { VersionedEntry } from '../../models/versioned-entry.js';
import type { CatalogKitQueries } from '../../ports/catalog-kit-queries.js';
import { KitsService } from './kits.service.js';

function kit(id: string, containedIds: readonly string[] = []): CatalogKit {
  return {
    id,
    manufacturer: 'games-workshop',
    name: id,
    factionIds: ['warhammer-40000/orks'],
    releases: [],
    minis: 10,
    isDraft: false,
    contains: containedIds.map((kitId) => ({ kitId, count: 1 })),
    variants: [],
  };
}

const C = kit('games-workshop/orks/c');
const B = kit('games-workshop/orks/b', [C.id]);
const A = kit('games-workshop/orks/a', [B.id]);

function latest(entry: CatalogKit): VersionedEntry<CatalogKit> {
  return { entry, version: 1, isRemoved: false };
}

function fakeQueries(kits: {
  found?: readonly CatalogKit[];
  catalog: readonly CatalogKit[];
  /** Every version of the kits, also older and removed ones. */
  versions?: readonly VersionedEntry<CatalogKit>[];
}): CatalogKitQueries {
  return {
    searchKits: (_text, limit) => Promise.resolve((kits.found ?? []).slice(0, limit).map(latest)),
    findKits: (ids) => Promise.resolve(kits.catalog.filter((entry) => ids.includes(entry.id)).map(latest)),
    findKitIdsBuildableAs: (text) =>
      Promise.resolve(
        kits.catalog
          .filter((entry) =>
            entry.variants.some((variant) =>
              variant.slots.some((slot) => slot.buildsAs.some((name) => name.toLowerCase().includes(text))),
            ),
          )
          .map((entry) => entry.id),
      ),
    findBundlesContaining: (ids) =>
      Promise.resolve(
        kits.catalog.filter((entry) => entry.contains.some((contained) => ids.includes(contained.kitId))).map(latest),
      ),
    findKitVersion: (id, version) =>
      Promise.resolve(kits.versions?.find((stored) => stored.entry.id === id && stored.version === version)),
    findFactions: () => Promise.resolve([]),
    findKitParts: () => Promise.resolve([]),
    findFactionNames: () => Promise.resolve(new Map()),
    findSystemNames: () => Promise.resolve(new Map()),
  };
}

describe('Kit search', () => {
  it('returns the kits a found bundle contains, also within contained bundles', async () => {
    const service = new KitsService(fakeQueries({ found: [A], catalog: [A, B, C] }));

    const result = await service.search('a');

    expect(result.containedKits.map((contained) => contained.entry.id)).toEqual([B.id, C.id]);
  });

  it('finds a bundle through a kit in it whose slots match the search', async () => {
    const nobz = {
      ...kit('games-workshop/orks/nobz'),
      variants: [{ name: 'Nobz', slots: [{ count: 5, buildsAs: ['Nob'], parts: [], factionIds: [] }] }],
    };

    const starter = kit('games-workshop/orks/starter', [nobz.id]);
    const bigBox = kit('games-workshop/orks/big-box', [starter.id]);
    const service = new KitsService(fakeQueries({ found: [nobz], catalog: [nobz, starter, bigBox] }));

    const result = await service.search('nob');

    expect(result.kits.map(({ entry }) => entry.id)).toEqual([bigBox.id, nobz.id, starter.id]);
  });

  it('tells that more kits match than it returns', async () => {
    const found = Array.from({ length: 51 }, (_, index) => kit(`games-workshop/orks/boyz-${index}`));
    const service = new KitsService(fakeQueries({ found, catalog: found }));

    const result = await service.search('boyz');

    expect(result.kits).toHaveLength(50);
    expect(result.hasMore).toBe(true);
  });

  it('does not tell of more kits when it returns every match', async () => {
    const found = Array.from({ length: 50 }, (_, index) => kit(`games-workshop/orks/boyz-${index}`));
    const service = new KitsService(fakeQueries({ found, catalog: found }));

    const result = await service.search('boyz');

    expect(result.kits).toHaveLength(50);
    expect(result.hasMore).toBe(false);
  });
});

describe('Kit of a box', () => {
  it('returns the kit in the version a box records, even when a newer one exists', async () => {
    const renamed = { ...C, name: 'C (renamed)' };

    const service = new KitsService(
      fakeQueries({
        catalog: [renamed],
        versions: [
          { entry: C, version: 1, isRemoved: false },
          { entry: renamed, version: 2, isRemoved: false },
        ],
      }),
    );

    const result = await service.find(C.id, 1);

    expect(result.kits).toEqual([{ entry: C, version: 1, isRemoved: false }]);
  });

  it('returns a kit that was removed from the catalog', async () => {
    const service = new KitsService(
      fakeQueries({ catalog: [], versions: [{ entry: C, version: 1, isRemoved: true }] }),
    );

    const result = await service.find(C.id, 1);

    expect(result.kits.map(({ entry }) => entry.id)).toEqual([C.id]);
  });

  it('returns the kits a bundle contains', async () => {
    const service = new KitsService(
      fakeQueries({ catalog: [A, B, C], versions: [{ entry: A, version: 1, isRemoved: false }] }),
    );

    const result = await service.find(A.id, 1);

    expect(result.containedKits.map(({ entry }) => entry.id)).toEqual([B.id, C.id]);
  });

  it('returns no kit for an unknown kit or version', async () => {
    const service = new KitsService(
      fakeQueries({ catalog: [C], versions: [{ entry: C, version: 1, isRemoved: false }] }),
    );

    const results = [await service.find('games-workshop/orks/unknown', 1), await service.find(C.id, 2)];

    expect(results.map((result) => result.kits)).toEqual([[], []]);
  });
});
