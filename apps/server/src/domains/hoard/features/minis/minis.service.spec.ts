import {
  LooseMiniOnSprueError,
  type Mini,
  type OwnFaction,
  type Part,
  PartsOfDifferentMinisError,
} from '@greyhoarder/domain/hoard';
import type { CatalogKitQueries } from '../../../catalog/api/index.js';
import type { HoardRepository } from '../../ports/hoard-repository.js';
import { UnknownFactionError } from './errors/unknown-faction.error.js';
import { UnknownMinisError } from './errors/unknown-minis.error.js';
import { NameTakenMeanwhileError } from '../../models/errors/name-taken-meanwhile.error.js';
import { UnknownPartError } from '../../models/errors/unknown-part.error.js';
import { MinisService } from './minis.service.js';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import type { PhotoFiles } from '../../ports/photo-files.js';

const BOY: Mini = {
  id: 'boy',
  name: 'Boy',
  factionIds: ['warhammer-40000/orks'],
  status: 'sprue',
  parts: [],
  boxId: 'boyz',
  isOnWorkbench: false,
};

const POWER_KLAW: Part = { id: 'power-klaw', name: 'Power Klaw', aliases: ['Power Claw'] };

const CRIMSON_WOLVES: OwnFaction = { id: 'own/crimson-wolves', name: 'Crimson Wolves' };

/** A hoard with these minis, this vocabulary and these own factions, which records what is stored. */
function fakeHoard(
  minis: readonly Mini[],
  parts: readonly Part[] = [POWER_KLAW],
  ownFactions: readonly OwnFaction[] = [],
) {
  const updateMinis = vi.fn<HoardRepository['updateMinis']>(() => Promise.resolve());
  const deleteMinis = vi.fn<HoardRepository['deleteMinis']>(() => Promise.resolve());

  const hoard: HoardRepository = {
    findBoxes: vi.fn(),
    findMinis: vi.fn(() => Promise.resolve([...minis])),
    findMinisByIds: vi.fn((_owner, ids) => Promise.resolve(minis.filter((mini) => ids.includes(mini.id)))),
    findParts: vi.fn(() => Promise.resolve([...parts])),
    findOwnFactions: vi.fn(() => Promise.resolve([...ownFactions])),
    findSteps: vi.fn(),
    addBoxes: vi.fn(),
    addMinis: vi.fn(() => Promise.resolve()),
    updateMinis,
    deleteMinis,
    deleteBoxes: vi.fn(),
  };

  return { hoard, updateMinis, deleteMinis };
}

const CATALOG: CatalogKitQueries = {
  searchKits: () => Promise.resolve([]),
  findKits: () => Promise.resolve([]),
  findKitVersion: () => Promise.resolve(undefined),
  findFactions: () => Promise.resolve([]),
  findKitParts: () => Promise.resolve([]),
  findFactionNames: () => Promise.resolve(new Map([['warhammer-40000/orks', 'Orks']])),
  findSystemNames: (factionIds) =>
    Promise.resolve(
      new Map(factionIds.includes('warhammer-40000/orks') ? [['warhammer-40000/orks', 'Warhammer 40,000']] : []),
    ),
};

describe('Minis service', () => {
  it('lists the game system names of the factions its minis refer to', async () => {
    const hoard = {
      findBoxes: vi.fn(),
      findMinis: vi.fn(() => Promise.resolve([BOY])),
      findMinisByIds: vi.fn(),
      findParts: vi.fn(),
      findOwnFactions: vi.fn(() => Promise.resolve([])),
      addBoxes: vi.fn(),
      updateMinis: vi.fn(),
    };

    const service = new MinisService(hoard, CATALOG);

    const { systemNames } = await service.list('owner');

    expect(systemNames).toEqual(new Map([['warhammer-40000/orks', 'Warhammer 40,000']]));
  });

  it("lists the names of the user's own factions its minis carry", async () => {
    const wolf = { ...BOY, factionIds: ['warhammer-40000/orks', 'own/crimson-wolves'] };
    const { hoard } = fakeHoard([wolf], [POWER_KLAW], [CRIMSON_WOLVES]);
    const service = new MinisService(hoard, CATALOG);

    const { factionNames } = await service.list('owner');

    expect(factionNames.get('own/crimson-wolves')).toBe('Crimson Wolves');
  });

  it("lists the factions the minis' factions are part of, up the whole chain, with their names", async () => {
    const wolf = { ...BOY, factionIds: ['warhammer-40000/crimson-wolves'] };
    const { hoard } = fakeHoard([wolf]);

    const factions = [
      { id: 'warhammer-40000/crimson-wolves', partOfId: 'warhammer-40000/dark-angels', name: 'Crimson Wolves' },
      { id: 'warhammer-40000/dark-angels', partOfId: 'warhammer-40000/space-marines', name: 'Dark Angels' },
      { id: 'warhammer-40000/space-marines', name: 'Space Marines' },
    ];

    const catalog: CatalogKitQueries = {
      searchKits: () => Promise.resolve([]),
      findKits: () => Promise.resolve([]),
      findKitVersion: () => Promise.resolve(undefined),
      findKitParts: () => Promise.resolve([]),
      findSystemNames: () => Promise.resolve(new Map()),
      findFactions: (ids) =>
        Promise.resolve(
          factions
            .filter((faction) => ids.includes(faction.id))
            .map(({ name: _name, ...faction }) => ({ ...faction, systemId: 'warhammer-40000' })),
        ),
      findFactionNames: (ids) =>
        Promise.resolve(
          new Map(factions.filter((faction) => ids.includes(faction.id)).map((faction) => [faction.id, faction.name])),
        ),
    };

    const service = new MinisService(hoard, catalog);

    const { partOf, factionNames } = await service.list('owner');

    expect(partOf).toEqual(
      new Map([
        ['warhammer-40000/crimson-wolves', 'warhammer-40000/dark-angels'],
        ['warhammer-40000/dark-angels', 'warhammer-40000/space-marines'],
      ]),
    );
    expect([...factionNames.values()]).toEqual(['Crimson Wolves', 'Dark Angels', 'Space Marines']);
  });

  it('applies the changes to every given mini', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY, { ...BOY, id: 'boy-2' }]);
    const service = new MinisService(hoard, CATALOG);

    await service.update('owner', ['boy', 'boy-2'], {
      name: 'Boss Nob',
      status: 'built',
      parts: [{ partId: 'power-klaw', isSwappable: true }],
    });

    expect(updateMinis).toHaveBeenCalledOnce();
    const [, stored] = updateMinis.mock.calls[0] ?? [];
    expect(stored?.changed.map(({ id, name, status, parts }) => ({ id, name, status, parts }))).toEqual(
      ['boy', 'boy-2'].map((id) => ({
        id,
        name: 'Boss Nob',
        status: 'built',
        parts: [{ partId: 'power-klaw', isSwappable: true }],
      })),
    );
  });

  it('refers to the part of the vocabulary that a given name or alias means', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const {
      minis: [mini],
    } = await service.update('owner', ['boy'], {
      parts: [{ name: 'power claw', isSwappable: false }],
    });

    expect(mini?.parts).toEqual([{ partId: 'power-klaw', isSwappable: false }]);
    expect(updateMinis).toHaveBeenCalledWith('owner', expect.objectContaining({ newParts: [] }));
  });

  it('adds a name the vocabulary does not know to it, once', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY, { ...BOY, id: 'boy-2' }]);
    const service = new MinisService(hoard, CATALOG);

    const { minis } = await service.update('owner', ['boy', 'boy-2'], {
      parts: [{ name: 'Grot Banner', isSwappable: false }],
    });

    const [, change] = updateMinis.mock.calls[0] ?? [];
    const newParts = change?.newParts;
    expect(newParts?.map((part) => part.name)).toEqual(['Grot Banner']);
    expect(minis.map((mini) => mini.parts[0]?.partId)).toEqual([newParts?.[0]?.id, newParts?.[0]?.id]);
  });

  it('takes the minis off the workbench when they are set to done', async () => {
    const { hoard } = fakeHoard([{ ...BOY, status: 'painted', isOnWorkbench: true }]);
    const service = new MinisService(hoard, CATALOG);

    const {
      minis: [mini],
    } = await service.update('owner', ['boy'], { status: 'done' });

    expect(mini?.isOnWorkbench).toBe(false);
  });

  it("changes nothing when one of the minis is not in the user's hoard", async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const update = service.update('owner', ['boy', 'someone-elses'], { name: 'Boss Nob' });

    await expect(update).rejects.toThrow(UnknownMinisError);
    expect(updateMinis).not.toHaveBeenCalled();
  });

  it("changes nothing when a part refers to an id that is not in the user's vocabulary", async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const update = service.update('owner', ['boy'], { parts: [{ partId: 'unknown', isSwappable: false }] });

    await expect(update).rejects.toThrow(UnknownPartError);
    expect(updateMinis).not.toHaveBeenCalled();
  });

  it('changes nothing when a faction is in neither the catalog nor its game systems', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const update = service.update('owner', ['boy'], { factions: [{ id: 'warhammer-40000/grots' }] });

    await expect(update).rejects.toThrow(UnknownFactionError);
    expect(updateMinis).not.toHaveBeenCalled();
  });

  it('adds a faction name the user has no own faction of to their own factions, once', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const { minis } = await service.update('owner', ['boy'], {
      factions: [{ name: 'Crimson Wolves' }, { name: 'crimson wolves' }],
    });

    const [, change] = updateMinis.mock.calls[0] ?? [];
    const newFactions = change?.newFactions;
    expect(newFactions?.map((faction) => faction.name)).toEqual(['Crimson Wolves']);
    expect(minis[0]?.factionIds).toEqual([newFactions?.[0]?.id]);
  });

  it('stores the change again with the own faction another change added meanwhile under its name', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    hoard.findOwnFactions = vi
      .fn<HoardRepository['findOwnFactions']>()
      .mockResolvedValueOnce([])
      .mockResolvedValue([CRIMSON_WOLVES]);
    updateMinis.mockRejectedValueOnce(new NameTakenMeanwhileError());
    const service = new MinisService(hoard, CATALOG);

    const { minis } = await service.update('owner', ['boy'], { factions: [{ name: 'Crimson Wolves' }] });

    expect(updateMinis).toHaveBeenCalledTimes(2);
    expect(updateMinis).toHaveBeenLastCalledWith('owner', expect.objectContaining({ newFactions: [] }));
    expect(minis[0]?.factionIds).toEqual(['own/crimson-wolves']);
  });

  it("changes nothing when an own faction is not one of the user's", async () => {
    const { hoard, updateMinis } = fakeHoard([BOY]);
    const service = new MinisService(hoard, CATALOG);

    const update = service.update('owner', ['boy'], { factions: [{ id: 'own/someone-elses' }] });

    await expect(update).rejects.toThrow(UnknownFactionError);
    expect(updateMinis).not.toHaveBeenCalled();
  });

  it('changes several minis at once, each keeping what was not changed', async () => {
    const slugga = { partId: 'slugga', isSwappable: false };
    const choppa = { partId: 'choppa', isSwappable: false };

    const { hoard, updateMinis } = fakeHoard([
      { ...BOY, status: 'built', parts: [slugga] },
      { ...BOY, id: 'boy-2', status: 'primed', parts: [choppa] },
    ]);

    const service = new MinisService(hoard, CATALOG);

    await service.change('owner', ['boy', 'boy-2'], {
      status: 'painted',
      addParts: [{ partId: 'power-klaw', isSwappable: true }],
    });

    expect(updateMinis).toHaveBeenCalledOnce();
    const [, stored] = updateMinis.mock.calls[0] ?? [];
    const klaw = { partId: 'power-klaw', isSwappable: true };
    expect(
      stored?.changed.map(({ id, name, status, factionIds, parts }) => ({ id, name, status, factionIds, parts })),
    ).toEqual([
      { id: 'boy', name: 'Boy', status: 'painted', factionIds: ['warhammer-40000/orks'], parts: [slugga, klaw] },
      { id: 'boy-2', name: 'Boy', status: 'painted', factionIds: ['warhammer-40000/orks'], parts: [choppa, klaw] },
    ]);
  });

  it('changes nothing when parts are changed on minis of different names', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY, { ...BOY, id: 'nob', name: 'Nob' }]);
    const service = new MinisService(hoard, CATALOG);

    await expect(
      service.change('owner', ['boy', 'nob'], { addParts: [{ partId: 'power-klaw', isSwappable: true }] }),
    ).rejects.toThrow(PartsOfDifferentMinisError);

    expect(updateMinis).not.toHaveBeenCalled();
  });

  it('creates a new part and a new own faction when changing several minis', async () => {
    const { hoard, updateMinis } = fakeHoard([BOY, { ...BOY, id: 'boy-2' }]);
    const service = new MinisService(hoard, CATALOG);

    const { minis, ownFactionNames } = await service.change('owner', ['boy', 'boy-2'], {
      addParts: [{ name: 'Rokkit pack', isSwappable: false }],
      addFactions: [{ name: 'Blood Axes' }, { name: 'blood axes' }],
    });

    const [, stored] = updateMinis.mock.calls[0] ?? [];
    const [newPart] = stored?.newParts ?? [];
    const [newFaction] = stored?.newFactions ?? [];
    expect(stored?.newParts.map((part) => part.name)).toEqual(['Rokkit pack']);
    expect(stored?.newFactions.map((faction) => faction.name)).toEqual(['Blood Axes']);
    expect(minis.map((mini) => mini.parts)).toEqual([
      [{ partId: newPart?.id, isSwappable: false }],
      [{ partId: newPart?.id, isSwappable: false }],
    ]);
    expect(minis.map((mini) => mini.factionIds)).toEqual([
      ['warhammer-40000/orks', newFaction?.id],
      ['warhammer-40000/orks', newFaction?.id],
    ]);
    expect(ownFactionNames).toEqual(new Map([[newFaction?.id, 'Blood Axes']]));
  });

  it('deletes an own faction the changed minis no longer carry', async () => {
    const wolf = { ...BOY, status: 'built' as const, factionIds: ['warhammer-40000/orks', 'own/crimson-wolves'] };
    const { hoard, updateMinis } = fakeHoard([wolf, { ...wolf, id: 'boy-2' }], [POWER_KLAW], [CRIMSON_WOLVES]);
    const service = new MinisService(hoard, CATALOG);

    await service.change('owner', ['boy', 'boy-2'], { removeFactionIds: ['own/crimson-wolves'] });

    expect(updateMinis).toHaveBeenCalledWith(
      'owner',
      expect.objectContaining({ droppedFactionIds: ['own/crimson-wolves'] }),
    );
  });

  it('keeps the boxes of deleted minis', async () => {
    const { hoard, deleteMinis } = fakeHoard([{ ...BOY, boxId: 'boyz' }]);
    const service = new MinisService(hoard, CATALOG);

    const { emptiedBoxIds } = await service.delete('owner', ['boy']);

    expect(deleteMinis).toHaveBeenCalledWith('owner', ['boy'], expect.objectContaining({ changed: [] }));
    expect(emptiedBoxIds).toEqual(['boyz']);
  });

  it('deletes the photos of deleted minis', async () => {
    const photo = { id: 'boy-photo', type: 'jpeg', addedAt: '2026-11-01T10:00:00.000Z' } as const;
    const { hoard } = fakeHoard([{ ...BOY, status: 'built', photo }]);
    const remove = vi.fn<PhotoFiles['remove']>(() => Promise.resolve());
    const service = new MinisService(hoard, CATALOG, partialFake<PhotoFiles>({ remove }));

    await service.delete('owner', ['boy']);

    expect(remove).toHaveBeenCalledWith('owner', [photo]);
  });

  it('keeps the photo of a mini that leaves the hoard', async () => {
    const photo = { id: 'boy-photo', type: 'jpeg', addedAt: '2026-11-01T10:00:00.000Z' } as const;
    const { hoard } = fakeHoard([{ ...BOY, status: 'built', photo }]);
    const remove = vi.fn<PhotoFiles['remove']>(() => Promise.resolve());
    const service = new MinisService(hoard, CATALOG, partialFake<PhotoFiles>({ remove }));

    const { minis } = await service.update('owner', ['boy'], { departure: { reason: 'sold', on: '2026-11-09' } });

    expect(minis[0]?.photo).toEqual(photo);
    expect(remove).not.toHaveBeenCalled();
  });

  it('records the catalog kit the minis are added from', async () => {
    const addMinis = vi.fn<HoardRepository['addMinis']>(() => Promise.resolve());
    const { hoard } = fakeHoard([]);
    hoard.addMinis = addMinis;

    const catalog = partialFake<CatalogKitQueries>({
      findFactionNames: () => Promise.resolve(new Map([['warhammer-40000/orks', 'Orks']])),
      findKitVersion: () =>
        Promise.resolve({
          entry: {
            id: 'games-workshop/orks/boyz-2026',
            manufacturer: 'games-workshop',
            name: 'Boyz',
            factionIds: ['warhammer-40000/orks'],
            releases: [{ year: 2026, sku: '50-80' }],
            minis: 10,
            isDraft: false,
            contains: [],
            variants: [],
          },
          version: 1,
          isRemoved: false,
        }),
    });

    const service = new MinisService(hoard, catalog);

    const [added] = await service.add('owner', {
      name: 'Boy',
      factions: [{ id: 'warhammer-40000/orks' }],
      status: 'built',
      parts: [],
      kit: { id: 'games-workshop/orks/boyz-2026', version: 1 },
      count: 1,
    });

    expect(added?.kit).toEqual({
      id: 'games-workshop/orks/boyz-2026',
      version: 1,
      name: 'Boyz (2026)',
      sku: '50-80',
    });
  });

  it('refuses to add minis without a box on the sprue', async () => {
    const addMinis = vi.fn<HoardRepository['addMinis']>(() => Promise.resolve());
    const { hoard } = fakeHoard([]);
    hoard.addMinis = addMinis;
    const service = new MinisService(hoard, CATALOG);

    const add = service.add('owner', {
      name: 'Boy',
      factions: [{ id: 'warhammer-40000/orks' }],
      status: 'sprue',
      parts: [],
      count: 1,
    });

    await expect(add).rejects.toThrow(LooseMiniOnSprueError);
    expect(addMinis).not.toHaveBeenCalled();
  });

  it('refuses to set a mini without a box back on the sprue', async () => {
    const { hoard, updateMinis } = fakeHoard([{ ...BOY, status: 'built', boxId: undefined }]);
    const service = new MinisService(hoard, CATALOG);

    const update = service.update('owner', ['boy'], { status: 'sprue' });

    await expect(update).rejects.toThrow(LooseMiniOnSprueError);
    expect(updateMinis).not.toHaveBeenCalled();
  });

  describe('steps', () => {
    const today = '2026-11-02';

    beforeEach(() => {
      vi.useFakeTimers({ now: new Date(`${today}T12:00:00`), toFake: ['Date'] });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('records the step of a mini whose status changes', async () => {
      const { hoard, updateMinis } = fakeHoard([{ ...BOY, status: 'built' }]);
      const service = new MinisService(hoard, CATALOG);

      await service.update('owner', ['boy'], { status: 'painted' });

      expect(updateMinis.mock.calls[0]?.[1].steps?.reached).toEqual([{ miniId: 'boy', status: 'painted', on: today }]);
    });

    it('records one step for today when a mini reaches a status again', async () => {
      const { hoard, updateMinis } = fakeHoard([{ ...BOY, status: 'primed' }]);
      const service = new MinisService(hoard, CATALOG);

      await service.update('owner', ['boy'], { status: 'painted' });

      expect(updateMinis.mock.calls[0]?.[1].steps).toEqual({
        reached: [{ miniId: 'boy', status: 'painted', on: today }],
        undone: [],
      });
    });

    it('records no step for a mini added as painted', async () => {
      const { hoard, updateMinis } = fakeHoard([]);
      const service = new MinisService(hoard, CATALOG);

      await service.add('owner', {
        name: 'Boy',
        count: 1,
        status: 'painted',
        factions: [],
        parts: [],
      });

      expect(hoard.addMinis).toHaveBeenCalled();
      expect(updateMinis).not.toHaveBeenCalled();
    });

    it('removes the steps of deleted minis', async () => {
      const { hoard, deleteMinis } = fakeHoard([{ ...BOY, status: 'painted' }]);
      const service = new MinisService(hoard, CATALOG);

      await service.delete('owner', ['boy']);

      expect(deleteMinis.mock.calls[0]?.[2].steps?.undone).toEqual([
        { miniId: 'boy', statuses: ['built', 'primed', 'painted', 'done'] },
      ]);
    });

    it('keeps the steps of a mini that left the hoard', async () => {
      const { hoard, updateMinis } = fakeHoard([{ ...BOY, status: 'painted' }]);
      const service = new MinisService(hoard, CATALOG);

      await service.update('owner', ['boy'], { departure: { reason: 'sold', on: today } });

      expect(updateMinis.mock.calls[0]?.[1].steps).toEqual({ reached: [], undone: [] });
    });
  });
});
