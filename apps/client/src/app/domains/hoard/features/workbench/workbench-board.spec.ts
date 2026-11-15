import type { Box, Mini } from '@greyhoarder/domain/hoard';
import { toSingleRows } from '../../application/minis/mini-row';
import { toWorkbenchColumns, workbenchCounts } from './workbench-board';

const BOXES: Box[] = [
  { id: 'a', name: 'Burna Boyz', factionIds: [], tags: [], addedOn: '2026-10-24', number: 1 },
  { id: 'b', name: 'Burna Boyz', factionIds: [], tags: [], addedOn: '2026-10-25', number: 2 },
];

function mini(id: string, differs: Partial<Mini> = {}): Mini {
  return { id, name: 'Burna Boy', factionIds: [], status: 'built', parts: [], isOnWorkbench: true, ...differs };
}

const rowsOf = (minis: readonly Mini[]) => toSingleRows(minis, BOXES, new Map());

/** Each column as "Status: name ×count, …". */
const shown = (minis: readonly Mini[], keptDoneIds: ReadonlySet<string> = new Set()) =>
  toWorkbenchColumns(rowsOf(minis), keptDoneIds).map(
    (column) =>
      `${column.status} ${column.count}: ${column.cards.map((card) => `${card.name} ×${card.minis.length}`).join(', ')}`,
  );

describe('Workbench board', () => {
  it('puts each mini on the workbench in the column of its status', () => {
    const minis = [mini('1', { name: 'Deff Dread' }), mini('2', { name: 'Nob', status: 'primed' })];

    const columns = shown(minis);

    expect(columns).toEqual(['built 1: Deff Dread ×1', 'primed 1: Nob ×1', 'painted 0: ', 'done 0: ']);
  });

  it('leaves out minis that are not on the workbench, gone or on the sprue', () => {
    const minis = [
      mini('1', { status: 'painted', isOnWorkbench: false }),
      mini('2', { departure: { reason: 'sold', on: '2026-11-01' } }),
      mini('3', { status: 'sprue' }),
    ];

    const columns = toWorkbenchColumns(rowsOf(minis));

    expect(columns.flatMap((column) => column.cards)).toEqual([]);
  });

  it('groups minis of a column with the same name, factions and parts, whatever their box', () => {
    const minis = [mini('1', { boxId: 'a' }), mini('2', { boxId: 'a' }), mini('3', { boxId: 'b' })];

    const columns = shown(minis);

    expect(columns[0]).toBe('built 3: Burna Boy ×3');
  });

  it('keeps alike minis of different statuses apart', () => {
    const minis = [mini('1'), mini('2'), mini('3'), mini('4', { status: 'primed' })];

    const columns = shown(minis);

    expect(columns.slice(0, 2)).toEqual(['built 3: Burna Boy ×3', 'primed 1: Burna Boy ×1']);
  });

  it('sorts the cards of a column by name', () => {
    const minis = [mini('1', { name: 'Deff Dread' }), mini('2')];

    const [built] = toWorkbenchColumns(rowsOf(minis));

    expect(built?.cards.map((card) => card.name)).toEqual(['Burna Boy', 'Deff Dread']);
  });

  it('names the box of a card, or counts the boxes of a group from several', () => {
    const minis = [
      mini('1', { name: 'Spanner', boxId: 'b' }),
      mini('2', { boxId: 'a' }),
      mini('3', { boxId: 'b' }),
      mini('4', { name: 'Warboss' }),
    ];

    const [built] = toWorkbenchColumns(rowsOf(minis));

    expect(built?.cards.map((card) => `${card.name}: ${card.box}`)).toEqual([
      'Burna Boy: 2 boxes',
      'Spanner: Burna Boyz #2',
      'Warboss: Without box',
    ]);
  });

  it('keeps a mini moved to done in the Done column while it is kept there', () => {
    const minis = [mini('1', { name: 'Nob', status: 'done', isOnWorkbench: false })];

    const columns = shown(minis, new Set(['1']));

    expect(columns[3]).toBe('done 1: Nob ×1');
  });

  it('counts the minis and their boxes', () => {
    const minis = [
      mini('1', { boxId: 'a' }),
      mini('2', { boxId: 'a' }),
      mini('3', { boxId: 'a' }),
      mini('4', { boxId: 'b' }),
      mini('5'),
    ];

    const counts = workbenchCounts(rowsOf(minis));

    expect(counts).toEqual({ minis: 5, boxes: 2 });
  });
});
