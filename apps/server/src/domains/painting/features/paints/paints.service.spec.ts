import type { CatalogPaint } from '@greyhoarder/domain/catalog';
import type { OwnPaint, Recipe } from '@greyhoarder/domain/painting';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import type { CatalogPaintQueries } from '../../../catalog/api/index.js';
import type { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownPaintError } from './errors/unknown-paint.error.js';
import { PaintsService } from './paints.service.js';

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

function baseColor(number: number): CatalogPaint {
  return {
    id: `games-workshop/base/${number}`,
    name: `Base ${number}`,
    brand: 'Citadel',
    range: 'Base',
    kind: 'opaque',
  };
}

/** A catalog that finds the paints of the one range it has, whatever is searched for. */
function fakeCatalog(paints: readonly CatalogPaint[] = []) {
  return partialFake<CatalogPaintQueries>({
    searchPaints: vi.fn((_search, { offset, limit }) =>
      Promise.resolve({
        paints: paints.slice(offset, offset + limit),
        total: paints.length,
      }),
    ),
  });
}

/** The own paints of anna, and nobody else's. */
function fakePaintsOfAnna() {
  const paintsOf = (ownerId: string) => (ownerId === 'anna' ? [RUST] : []);
  const updateOwnPaint = vi.fn<PaintingRepository['updateOwnPaint']>(() => Promise.resolve());
  const deleteOwnPaint = vi.fn<PaintingRepository['deleteOwnPaint']>(() => Promise.resolve());

  const painting = partialFake<PaintingRepository>({
    findOwnPaints: vi.fn((ownerId) => Promise.resolve(paintsOf(ownerId))),
    findOwnPaint: vi.fn((ownerId, id) => Promise.resolve(paintsOf(ownerId).find((paint) => paint.id === id))),
    updateOwnPaint,
    deleteOwnPaint,
  });

  return { painting, updateOwnPaint, deleteOwnPaint };
}

describe('Paints service', () => {
  it('treats an own paint of another user as not existing when it is searched, changed or deleted', async () => {
    const { painting, updateOwnPaint, deleteOwnPaint } = fakePaintsOfAnna();
    const service = new PaintsService(painting, fakeCatalog());

    const found = await service.search('ben', 'rust', 0);
    const changing = () => service.update('ben', 'rust', { name: 'Mine', kind: 'opaque', hex: '#000000' });
    const deleting = () => service.delete('ben', 'rust');

    expect(found.paints).toEqual([]);
    await expect(changing()).rejects.toThrow(UnknownPaintError);
    await expect(deleting()).rejects.toThrow(UnknownPaintError);
    expect(updateOwnPaint).not.toHaveBeenCalled();
    expect(deleteOwnPaint).not.toHaveBeenCalled();
  });

  it('keeps a deleted own paint in the recipes as it was', async () => {
    const oldMetal: Recipe = { id: 'old-metal', name: 'Old metal', steps: [{ technique: 'sponge', paint: RUST }] };
    let ownPaints = [RUST];

    // Any write to a recipe would fail the test: only deleting the paint itself is faked.
    const painting = partialFake<PaintingRepository>({
      findOwnPaints: vi.fn(() => Promise.resolve(ownPaints)),
      findOwnPaint: vi.fn((_ownerId, id) => Promise.resolve(ownPaints.find((paint) => paint.id === id))),
      findRecipes: vi.fn(() => Promise.resolve([oldMetal])),
      deleteOwnPaint: vi.fn((_ownerId, id) => {
        ownPaints = ownPaints.filter((paint) => paint.id !== id);

        return Promise.resolve();
      }),
    });

    const service = new PaintsService(painting, fakeCatalog());

    await service.delete('anna', RUST.id);

    const found = await service.search('anna', 'rust', 0);
    const recipes = await painting.findRecipes('anna');

    expect(found.paints).toEqual([]);
    expect(recipes[0]?.steps[0]?.paint).toEqual(RUST);
  });

  it("finds the user's own paints before those of the catalog", async () => {
    const { painting } = fakePaintsOfAnna();
    const service = new PaintsService(painting, fakeCatalog([baseColor(1), baseColor(2)]));

    const found = await service.search('anna', 'rust', 0);

    expect(found.paints).toEqual([RUST, baseColor(1), baseColor(2)]);
    expect(found.total).toBe(3);
  });

  it('goes on with the paints of the catalog where the page before ended', async () => {
    const { painting } = fakePaintsOfAnna();
    const catalogPaints = Array.from({ length: 60 }, (_, index) => baseColor(index));
    const service = new PaintsService(painting, fakeCatalog(catalogPaints));

    const first = await service.search('anna', 'rust', 0);
    const second = await service.search('anna', 'rust', first.paints.length);

    expect(first.paints).toHaveLength(50);
    expect([...first.paints, ...second.paints]).toEqual([RUST, ...catalogPaints]);
  });
});
