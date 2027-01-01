import type { OwnPaint } from '@greyhoarder/domain/painting';
import { searchOwnPaints } from './own-paint-search.js';

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

describe('Own paint search', () => {
  it('finds an own paint by its name and its kind, ignoring case', () => {
    const ofItsKind = searchOwnPaints([RUST], ['RUST', 'texture']);
    const ofAnotherKind = searchOwnPaints([RUST], ['rust', 'metallic']);

    expect(ofItsKind).toEqual([RUST]);
    expect(ofAnotherKind).toEqual([]);
  });
});
