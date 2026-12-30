import type { CatalogPaint } from '@greyhoarder/domain/catalog';
import type { OwnPaint, Recipe } from '@greyhoarder/domain/painting';
import { recipesWithChangedPaint } from './changed-paint.js';

const LEADBELCHER: CatalogPaint = {
  id: 'games-workshop/base/leadbelcher',
  name: 'Leadbelcher',
  brand: 'Citadel',
  range: 'Base',
  kind: 'metallic',
};

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };
const BRIGHTER_RUST: OwnPaint = { ...RUST, hex: '#b5622f' };

describe('Changing an own paint', () => {
  it('shows a changed own paint as it is now in every recipe that uses it', () => {
    const rustyChains: Recipe = {
      id: 'rusty-chains',
      name: 'Rusty chains',
      steps: [
        { technique: 'basecoat', paint: LEADBELCHER },
        { technique: 'sponge', paint: RUST, place: 'Links' },
      ],
    };

    const oldMetal: Recipe = {
      id: 'old-metal',
      name: 'Old metal',
      steps: [{ technique: 'wash', paint: LEADBELCHER, mix: { paint: RUST, ratio: [2, 1] } }],
    };

    const cleanMetal: Recipe = {
      id: 'clean-metal',
      name: 'Clean metal',
      steps: [{ technique: 'basecoat', paint: LEADBELCHER }],
    };

    const changed = recipesWithChangedPaint([rustyChains, oldMetal, cleanMetal], BRIGHTER_RUST);

    expect(changed).toEqual([
      {
        ...rustyChains,
        steps: [
          { technique: 'basecoat', paint: LEADBELCHER },
          { technique: 'sponge', paint: BRIGHTER_RUST, place: 'Links' },
        ],
      },
      {
        ...oldMetal,
        steps: [{ technique: 'wash', paint: LEADBELCHER, mix: { paint: BRIGHTER_RUST, ratio: [2, 1] } }],
      },
    ]);
  });
});
