import { isNameTaken } from './unique-name.js';

describe('Name of a recipe or scheme', () => {
  it('counts names as the same that differ only in case or surrounding spaces', () => {
    const saved = [{ id: 'goffs', name: 'Goffs' }];

    const isTaken = (name: string) => isNameTaken({ id: 'new', name }, saved);

    expect(isTaken(' goffs ')).toBe(true);
    expect(isTaken('Goffs 2')).toBe(false);
  });
});
