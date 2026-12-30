import { InvalidPaintError } from './errors/invalid-paint.error.js';
import { type OwnPaint, parseOwnPaint } from './own-paint.js';

const RUST: OwnPaint = { id: 'rust', name: "Grandpa's rust", kind: 'texture', hex: '#8a4a2b' };

describe('Own paint', () => {
  it.each(['', '   '])('refuses an own paint without a name', (name) => {
    const nameless = { ...RUST, name };

    const parse = () => parseOwnPaint(nameless);

    expect(parse).toThrow(InvalidPaintError);
  });
});
