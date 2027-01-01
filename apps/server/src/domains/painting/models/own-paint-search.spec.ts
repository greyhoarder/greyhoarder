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

  it('lists own paints by name', () => {
    const blood: OwnPaint = { id: 'blood', name: 'dried blood', kind: 'texture', hex: '#5a1a1a' };
    const verdigris: OwnPaint = { id: 'verdigris', name: 'Verdigris', kind: 'texture', hex: '#4fa08b' };

    const found = searchOwnPaints([verdigris, RUST, blood], ['texture']);

    expect(found).toEqual([blood, RUST, verdigris]);
  });
});
