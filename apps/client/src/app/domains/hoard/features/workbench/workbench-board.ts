import { type HobbyStatus, hobbyStatuses, isGone, leavesWorkbench } from '@greyhoarder/domain/hoard';
import { type HoardGroup, originLabel, toHoardGroups } from '../../application/minis/hoard-group';
import type { MiniRow } from '../../application/minis/mini-row';
import { boxLabel } from '../../util/box-labels';

/** The columns of the workbench: every status past the sprue. */
export const BOARD_STATUSES: readonly HobbyStatus[] = hobbyStatuses.filter((status) => status !== 'sprue');

/** The place that takes minis off the workbench. */
export const OFF = 'off';

/** Where a card is dropped: a column, or the place that takes minis off the workbench. */
export type DropTarget = HobbyStatus | typeof OFF;

/** Minis dropped together, while the server stores it. */
export interface Move {
  readonly target: DropTarget;
}

/** One mini as a line of an opened group. */
export interface WorkbenchMini {
  readonly id: string;
  readonly name: string;
  /** Its box with its number, the kit of a mini without a box, or "Without box". */
  readonly box: string;
  readonly photoUrl?: string;
}

/** A single mini, or the minis of one column with the same name, factions and parts (docs/screens/workbench.md). */
export interface WorkbenchCard {
  readonly id: string;
  readonly name: string;
  /** Where its minis come from; several boxes or kits counted, e.g. "2 boxes". */
  readonly box: string;
  readonly status: HobbyStatus;
  /** Of its mini whose photo was added last. */
  readonly photoUrl?: string;
  readonly minis: readonly WorkbenchMini[];
}

export interface WorkbenchColumn {
  readonly status: HobbyStatus;
  /** Sorted by name. */
  readonly cards: readonly WorkbenchCard[];
  /** How many minis its cards hold. */
  readonly count: number;
}

/**
 * The rows the workbench shows: minis on it that are neither gone nor on the sprue, and the done
 * ones kept on the board since they were moved to Done (docs/domains/hoard.md, Workbench).
 */
export function onWorkbench(rows: readonly MiniRow[], keptDoneIds: ReadonlySet<string> = new Set()): MiniRow[] {
  return rows.filter(
    (row) =>
      !isGone(row) &&
      row.status !== 'sprue' &&
      (row.isOnWorkbench || (row.status === 'done' && keptDoneIds.has(row.id))),
  );
}

/** The rows as they are once the server has stored the moves: to a status, where done takes them off, or off the board. */
export function withMoves(rows: readonly MiniRow[], moves: ReadonlyMap<string, Move>): MiniRow[] {
  return rows.map((row) => {
    const target = moves.get(row.id)?.target;

    if (target === undefined) {
      return row;
    }

    return target === OFF
      ? { ...row, isOnWorkbench: false }
      : { ...row, status: target, isOnWorkbench: !leavesWorkbench(target) };
  });
}

/** The minis on the workbench in a column per status, alike ones of a column as one card. */
export function toWorkbenchColumns(
  rows: readonly MiniRow[],
  keptDoneIds: ReadonlySet<string> = new Set(),
): WorkbenchColumn[] {
  const shown = onWorkbench(rows, keptDoneIds);

  return BOARD_STATUSES.map((status) => {
    const cards = toHoardGroups(shown.filter((row) => row.status === status))
      .map((group) => cardOf(group, status))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { status, cards, count: cards.reduce((count, card) => count + card.minis.length, 0) };
  });
}

export interface WorkbenchCounts {
  readonly minis: number;
  /** Minis without a box count no box. */
  readonly boxes: number;
}

/** How many minis the workbench holds, and from how many boxes. */
export function workbenchCounts(
  rows: readonly MiniRow[],
  keptDoneIds: ReadonlySet<string> = new Set(),
): WorkbenchCounts {
  const shown = onWorkbench(rows, keptDoneIds);

  return { minis: shown.length, boxes: new Set(shown.flatMap((row) => row.boxId ?? [])).size };
}

/** Whether the row's name, box or kit contains the query, ignoring case. */
export function matchesWorkbenchSearch(row: MiniRow, query: string): boolean {
  const needle = query.trim().toLowerCase();

  return [row.name, row.box, row.kit].some((text) => text?.toLowerCase().includes(needle));
}

function cardOf(group: HoardGroup, status: HobbyStatus): WorkbenchCard {
  return {
    id: `${status}:${group.id}`,
    name: group.name,
    box: originLabel(group.boxes, group.kits),
    status,
    photoUrl: group.photoUrl,
    minis: group.rows.map((row) => ({
      id: row.id,
      name: row.name,
      box: originLabel(
        row.box === undefined ? [] : [boxLabel(row.box, row.boxNumber)],
        row.kit === undefined ? [] : [row.kit],
      ),
      photoUrl: row.photoUrl,
    })),
  };
}
