import type { OwnPaint, Recipe } from '@greyhoarder/domain/painting';
import { partialFake } from '../../../../shared/testing/partial-fake.js';
import type { CatalogPaintQueries } from '../../../catalog/api/index.js';
import type { PaintingRepository } from '../../ports/painting-repository.js';
import { UnknownPaintError } from './errors/unknown-paint.error.js';
import { PaintsService } from './paints.service.js';

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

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
    const catalog = partialFake<CatalogPaintQueries>({ findPaints: vi.fn(() => Promise.resolve([])) });
    const service = new PaintsService(painting, catalog);

    const found = await service.search('ben', { text: 'rust' });
    const changing = () => service.update('ben', 'rust', { name: 'Mine', kind: 'opaque', hex: '#000000' });
    const deleting = () => service.delete('ben', 'rust');

    expect(found).toEqual([]);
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

    const catalog = partialFake<CatalogPaintQueries>({ findPaints: vi.fn(() => Promise.resolve([])) });
    const service = new PaintsService(painting, catalog);

    await service.delete('anna', RUST.id);

    const found = await service.search('anna', { text: 'rust' });
    const recipes = await painting.findRecipes('anna');

    expect(found).toEqual([]);
    expect(recipes[0]?.steps[0]?.paint).toEqual(RUST);
  });
});
