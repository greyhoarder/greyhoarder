import { InvalidSchemeError } from './errors/invalid-scheme.error.js';
import { parseScheme } from './scheme.js';

describe('Scheme', () => {
  it('refuses a scheme without areas', () => {
    const empty = { id: 'goffs', name: 'Goffs', areas: [] };

    const parse = () => parseScheme(empty);

    expect(parse).toThrow(new InvalidSchemeError('A scheme needs at least one area.'));
  });

  it('refuses the same area twice, ignoring case', () => {
    const twice = { id: 'goffs', name: 'Goffs', areas: [{ name: 'Skin' }, { name: 'Armour' }, { name: ' skin' }] };

    const parse = () => parseScheme(twice);

    expect(parse).toThrow(new InvalidSchemeError('The area "skin" is there twice.'));
  });
});
