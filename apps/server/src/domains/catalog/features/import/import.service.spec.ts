import type { CatalogKit, CatalogPaint } from '@greyhoarder/domain/catalog';
import type { CatalogImport } from '../../models/catalog-import.js';
import type { CatalogSnapshot } from '../../models/catalog-snapshot.js';
import type { ImportedCatalog } from '../../models/imported-catalog.js';
import { ImportService } from './import.service.js';

function kit(id: string, minis = 10): CatalogKit {
  return {
    id,
    manufacturer: 'games-workshop',
    name: id,
    factionIds: ['warhammer-40000/orks'],
    releases: [],
    minis,
    isDraft: false,
    contains: [],
    variants: [{ name: id, slots: [{ count: minis, buildsAs: ['Boy'], parts: [], factionIds: [] }] }],
  };
}

const AGRAX: CatalogPaint = {
  id: 'games-workshop/shade/agrax-earthshade',
  name: 'Agrax Earthshade',
  brand: 'Citadel',
  range: 'Shade',
  kind: 'wash',
  hex: '#734F38',
};

const NOTHING_IMPORTED: ImportedCatalog = { systems: [], factions: [], kits: [], paints: [] };
const NOTHING_SKIPPED: CatalogSnapshot['skipped'] = { systemIds: [], factionIds: [], kitIds: [], paintRangeIds: [] };

describe('Catalog import', () => {
  /** A snapshot that says nothing about paints has none. */
  function importWhere(
    snapshot: Omit<CatalogSnapshot, 'paints'> & Partial<Pick<CatalogSnapshot, 'paints'>>,
    imported: ImportedCatalog,
    lastHash?: string,
  ) {
    const applyImport = vi.fn((_catalogImport: CatalogImport) => Promise.resolve());

    const service = new ImportService(
      { load: () => Promise.resolve({ paints: [], ...snapshot }) },
      {
        findLastSnapshotHash: () => Promise.resolve(lastHash),
        findImported: () => Promise.resolve(imported),
        applyImport,
      },
    );

    return { service, applyImport };
  }

  it('imports every system, faction and kit as version 1 on the first start', async () => {
    const system = { id: 'warhammer-40000', name: 'Warhammer 40,000', groups: [] };
    const faction = { id: 'warhammer-40000/orks', systemId: 'warhammer-40000', name: 'Orks' };
    const boyz = kit('games-workshop/orks/boyz');

    const { service, applyImport } = importWhere(
      { hash: 'first', systems: [system], factions: [faction], kits: [boyz], skipped: NOTHING_SKIPPED },
      NOTHING_IMPORTED,
    );

    await service.importSnapshot();

    expect(applyImport).toHaveBeenCalledWith({
      snapshotHash: 'first',
      systems: { versions: [{ entry: system, version: 1 }], removedIds: [], restoredIds: [] },
      factions: { versions: [{ entry: faction, version: 1 }], removedIds: [], restoredIds: [] },
      kits: { versions: [{ entry: boyz, version: 1 }], removedIds: [], restoredIds: [] },
      paints: { versions: [], removedIds: [], restoredIds: [] },
    });
  });

  it('imports nothing when the catalog has not changed since the last import', async () => {
    const boyz = kit('games-workshop/orks/boyz');

    const { service, applyImport } = importWhere(
      { hash: 'same', systems: [], factions: [], kits: [boyz], skipped: NOTHING_SKIPPED },
      { ...NOTHING_IMPORTED, kits: [{ entry: boyz, version: 1, isRemoved: false }] },
      'same',
    );

    await service.importSnapshot();

    expect(applyImport).not.toHaveBeenCalled();
  });

  it('gives a changed kit the next version and leaves unchanged kits as they are', async () => {
    const intercessors = kit('games-workshop/space-marines/intercessors');
    const changedBoyz = kit('games-workshop/orks/boyz', 11);

    const { service, applyImport } = importWhere(
      { hash: 'second', systems: [], factions: [], kits: [changedBoyz, intercessors], skipped: NOTHING_SKIPPED },
      {
        ...NOTHING_IMPORTED,
        kits: [
          { entry: kit('games-workshop/orks/boyz', 10), version: 1, isRemoved: false },
          { entry: intercessors, version: 1, isRemoved: false },
        ],
      },
      'first',
    );

    await service.importSnapshot();

    expect(applyImport.mock.calls[0]?.[0].kits).toEqual({
      versions: [{ entry: changedBoyz, version: 2 }],
      removedIds: [],
      restoredIds: [],
    });
  });

  it('does not mark a kit as removed while its file is broken', async () => {
    const boyz = kit('games-workshop/orks/boyz');

    const { service, applyImport } = importWhere(
      {
        hash: 'broken',
        systems: [],
        factions: [],
        kits: [],
        skipped: { ...NOTHING_SKIPPED, kitIds: [boyz.id] },
      },
      { ...NOTHING_IMPORTED, kits: [{ entry: boyz, version: 1, isRemoved: false }] },
      'first',
    );

    await service.importSnapshot();

    expect(applyImport.mock.calls[0]?.[0].kits.removedIds).toEqual([]);
  });

  it('does not mark the factions of a system as removed while its file is broken', async () => {
    const system = { id: 'warhammer-40000', name: 'Warhammer 40,000', groups: [] };
    const orks = { id: 'warhammer-40000/orks', systemId: 'warhammer-40000', name: 'Orks' };

    const { service, applyImport } = importWhere(
      {
        hash: 'broken',
        systems: [],
        factions: [],
        kits: [],
        skipped: { ...NOTHING_SKIPPED, systemIds: [system.id] },
      },
      {
        ...NOTHING_IMPORTED,
        systems: [{ entry: system, version: 1, isRemoved: false }],
        factions: [{ entry: orks, version: 1, isRemoved: false }],
      },
      'first',
    );

    await service.importSnapshot();

    const { systems, factions } = applyImport.mock.calls[0]?.[0] ?? {};
    expect(systems?.removedIds).toEqual([]);
    expect(factions?.removedIds).toEqual([]);
  });

  it('imports every paint as version 1 on the first start', async () => {
    const { service, applyImport } = importWhere(
      { hash: 'first', systems: [], factions: [], kits: [], paints: [AGRAX], skipped: NOTHING_SKIPPED },
      NOTHING_IMPORTED,
    );

    await service.importSnapshot();

    expect(applyImport.mock.calls[0]?.[0].paints).toEqual({
      versions: [{ entry: AGRAX, version: 1 }],
      removedIds: [],
      restoredIds: [],
    });
  });

  it('does not mark the paints of a range as removed while its file is broken', async () => {
    const { service, applyImport } = importWhere(
      {
        hash: 'broken',
        systems: [],
        factions: [],
        kits: [],
        paints: [],
        skipped: { ...NOTHING_SKIPPED, paintRangeIds: ['games-workshop/shade'] },
      },
      { ...NOTHING_IMPORTED, paints: [{ entry: AGRAX, version: 1, isRemoved: false }] },
      'first',
    );

    await service.importSnapshot();

    expect(applyImport.mock.calls[0]?.[0].paints.removedIds).toEqual([]);
  });
});
