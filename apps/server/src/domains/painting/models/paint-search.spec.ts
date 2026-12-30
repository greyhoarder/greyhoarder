import type { CatalogPaint } from '@greyhoarder/domain/catalog';
import type { OwnPaint } from '@greyhoarder/domain/painting';
import { searchPaints } from './paint-search.js';

const AGRAX: CatalogPaint = {
  id: 'games-workshop/shade/agrax-earthshade',
  name: 'Agrax Earthshade',
  brand: 'Citadel',
  range: 'Shade',
  kind: 'wash',
  hex: '#5a4a3a',
};

const SEPIA_INK: CatalogPaint = {
  id: 'vallejo/game-color/sepia-ink',
  name: 'Sepia Ink',
  brand: 'Vallejo',
  range: 'Game Color',
  kind: 'ink',
  code: '72.090',
};

const MODEL_BLACK: CatalogPaint = {
  id: 'vallejo/model-color/black',
  name: 'Matt Black',
  brand: 'Vallejo',
  range: 'Model Color',
  kind: 'opaque',
};

const WARPAINTS_BLACK: CatalogPaint = {
  id: 'army-painter/warpaints/matt-black',
  name: 'Matt Black',
  brand: 'The Army Painter',
  range: 'Warpaints',
  kind: 'opaque',
};

const FANATIC_BLACK: CatalogPaint = {
  id: 'army-painter/fanatic/matt-black',
  name: 'Matt Black',
  brand: 'The Army Painter',
  range: 'Warpaints Fanatic',
  kind: 'opaque',
};

const GREEDY_GOLD: CatalogPaint = {
  id: 'army-painter/warpaints/greedy-gold',
  name: 'Greedy Gold',
  brand: 'The Army Painter',
  range: 'Warpaints',
  kind: 'metallic',
};

const GOLD_YELLOW: CatalogPaint = {
  id: 'vallejo/model-color/gold-yellow',
  name: 'Gold Yellow',
  brand: 'Vallejo',
  range: 'Model Color',
  kind: 'opaque',
};

const CATALOG = [AGRAX, SEPIA_INK, MODEL_BLACK, WARPAINTS_BLACK, FANATIC_BLACK, GREEDY_GOLD, GOLD_YELLOW];

describe('Searching paints', () => {
  it.each([
    ['agrax', AGRAX],
    ['citadel', AGRAX],
    ['SHADE', AGRAX],
    ['72.090', SEPIA_INK],
  ])('finds paints by name, brand, range or product code, ignoring case', (text, expected) => {
    const found = searchPaints([], CATALOG, { text });

    expect(found).toEqual([expected]);
  });

  it('finds only paints that match every word of the search', () => {
    const found = searchPaints([], CATALOG, { text: 'vallejo black' });

    expect(found).toEqual([MODEL_BLACK]);
  });

  it('lists paints of the same name once per range', () => {
    const found = searchPaints([], CATALOG, { text: 'matt black' });

    expect(found.map((paint) => paint.range)).toEqual(['Warpaints', 'Warpaints Fanatic', 'Model Color']);
  });

  it('finds only paints of the chosen kind', () => {
    const found = searchPaints([], CATALOG, { text: 'gold', kind: 'metallic' });

    expect(found).toEqual([GREEDY_GOLD]);
  });

  it('returns at most 50 paints', () => {
    const many = Array.from({ length: 60 }, (_, index) => ({ ...MODEL_BLACK, id: `vallejo/model-color/${index}` }));

    const found = searchPaints([], many, { text: 'black' });

    expect(found).toHaveLength(50);
  });

  it("finds the user's own paints before those of the catalog", () => {
    const own: OwnPaint = { id: 'own-black', name: 'Workshop black', kind: 'opaque', hex: '#101010' };

    const found = searchPaints([own], CATALOG, { text: 'black' });

    expect(found[0]).toEqual(own);
    expect(found).toHaveLength(4);
  });
});
