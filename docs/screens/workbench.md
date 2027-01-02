# Screen: Workbench

- **Route:** `/workbench`
- **Domain:** `hoard`
- **Use cases:** [Work through the workbench](../use-cases/work-on-the-workbench.md)
- **Related:** [Domain: hoard](../domains/hoard.md#workbench),
  [Shell](shell.md), [Hoard](hoard.md), [Mini](mini.md)

## Purpose

The minis the user is working on, as a board with one column per status.
Dragging a mini to another column sets its status; Done ends the work on
it.

## Layout

Inside the [shell](shell.md), one content column over the full width
beside the sidebar, from top to bottom:

1. Header: title and summary.
2. Filter row, built like the one of the [Hoard](hoard.md#layout): the
   search field, the filter chip "Faction", then "Reset" while the search
   or the filter narrows the board.
3. The board: the columns Built, Primed, Painted and Done side by side
   with a `gap-4`, all equally wide and at least 256 px (`min-w-64`). When
   they don't fit, the board scrolls sideways and each column snaps to the
   left edge; the page itself never scrolls sideways.

**Column:** a header line with a bottom border: a small square in the
color of the status, the status in muted text and, on the right, the
number of its minis in semibold. Below it the cards, stacked with a
`gap-2`, sorted by name. The column is as tall as the tallest one, so that
its whole height takes a drop.

**Card:** a card (`rounded-xl`, `border`, `bg-card`) for a single mini or
a group, from left to right in one line with `p-3`:

- the drag handle: a strip over the full height of the card, 32 px wide
  (`w-8`), with a grip icon in muted text in its middle; the card has no
  padding on that side;
- the photo, cut to a square of 40 px (`size-10`, `rounded-md`): of a
  group that of its mini whose photo was added last; a placeholder with
  diagonal stripes while there is none;
- the name in semibold, below it in small muted text the box with its
  number, the kit of a mini without a box, or for a group from several of
  them their count; both cut off with an ellipsis;
- for a group "×{count}" in muted text and a chevron, which opens it.

A card has no menu.

An opened group shows, below a border, one line per mini built like the
card without its frame: drag handle, photo (`size-8`), name, box.

**Take-off zone:** only while a card or a line is dragged, a bar over the
width of the content sticks to the bottom of the window: a dashed border
on the `card` surface, `rounded-xl`, `p-4`, its text centered in muted
text with an icon before it.

**Recipe footer (later):** below the line of a card, after a border, a
footer will show the recipe of the mini or group: the paints as small
overlapping round swatches, the recipe's name and its progress on the
right, or "+ Recipe" while it has none. The card is built so that this
footer can be added; nothing of it is shown yet.

**Narrow screens:** the columns are 288 px wide (`w-72`), so the next
column peeks in at the right edge; the filter row wraps, the search field
taking the full width.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | Workbench · Greyhoarder |
| Title | Workbench |
| Summary | {minis} minis from {boxes} boxes; one: 1 mini from 1 box; minis without a box count no box |
| Search placeholder | Search name or box |
| Search (accessible name) | Search the workbench |
| Filter chip | Faction, as on the [Hoard](hoard.md#content) |
| Reset button | Reset ✕ |
| Column headers | Built · Primed · Painted · Done, each with its count; narrowed: the count of the shown minis |
| Box line | {box} #{number}; the kit of a mini without a box; "Without box"; a group from several: "{n} boxes", "{n} kits" or "{n} boxes, {n} kits" |
| Group count | ×{count} (accessible name: "{count} minis") |
| Group toggle (accessible name) | {name}, {count} minis |
| Drag handle (accessible name) | Move {name} |
| Take-off zone | Take off the workbench |
| Empty column | Nothing here. |
| Empty Done column | Drag finished minis here. They leave the workbench. |
| Empty workbench | Nothing on your workbench. Put built minis here from the hoard. — link: Go to the hoard |
| No results | No minis match "{search}". / No minis match the filter. |
| Loading failed | Can't load your workbench right now. Try again in a moment. |
| Saving failed | Your change was not saved. {reason} |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Loading | The minis are being loaded | Summary and each column show skeletons: two cards per column |
| Empty | No mini is on the workbench | The "Empty workbench" text in a dashed frame with its link in place of the board; no filter row |
| Board | Minis are on the workbench | The four columns; a column without minis shows its empty text in a dashed frame |
| No results | Search or filter match nothing | The "No results" text in a dashed frame in place of the board; "Reset" in the filter row |
| Dragging | A card or a line is being dragged | The dragged card follows the pointer; an empty dashed place shows the column it goes to, in an empty column instead of its text, and is gone while the pointer is outside the board; the column under the pointer has a dashed `primary` border and a faint `primary` surface; the take-off zone shows, with a `primary` border and text while the pointer is over it |
| Just done | A mini was moved to Done on this visit | Its card stays in Done, like every other card, until the user leaves the screen |
| Saving failed | The server did not save a move | The card is back in its column; the "Saving failed" text in `destructive` above the board, announced to screen readers, until the next move |
| Loading failed | The minis can't be loaded | The "Loading failed" text in `destructive` in place of the board |

## Behavior

- **Board:** shows the user's minis on the workbench that are not gone,
  each in the column of its status. Minis of one column with the same
  name, factions and parts form a group; a single mini is a card of its
  own. Groups are closed at first.
- **Dragging:** a card is dragged by its handle or anywhere on it, with
  the mouse or by touch after a long press; dropping it on another column
  moves the mini, or every mini of a group, to that status, saved at once.
  The board shows it there before the server has answered, and back in its
  column when saving fails. A line of an opened group moves that one mini.
  Dropping on the same column or outside the board changes nothing. On the
  header of a column, between two columns or in the margin beside them, the
  card goes to the column with the dashed border. The order within a column
  can't be changed.
- **Taking off:** dropping a card or a line on the take-off zone removes
  the mini, or every mini of the group, from the board at once and keeps
  its status; it is back in its column when saving fails.
- **Done:** a mini moved to Done is done and off the workbench
  ([domain](../domains/hoard.md#workbench)); the board keeps showing it in
  Done until the user leaves the screen. Moved back to another column
  while it is shown, it is on the workbench again.
- **Opening a mini:** the name of a single mini, or of a line of a group,
  opens the [Mini](mini.md) screen; its back link returns to the
  workbench. The name of a closed group opens the group.
- **Search and filter:** the search matches name and box; the faction
  filter follows [Lists of minis](../domains/hoard.md#lists-of-minis).
  Both are forgotten when the user leaves the screen.
- **Accessibility:** each column is a region named after its status and
  count; a move is announced to screen readers ("{name} moved to
  {status}"). The board changes the status by dragging only; with the
  keyboard it is changed on the [Mini](mini.md) screen, which the names
  open.

## Test IDs

`workbench-summary`, `workbench-search`, `workbench-filter-faction`,
`workbench-filter-reset`, `workbench-column` (with `data-status`),
`workbench-column-count`, `workbench-column-cards`,
`workbench-column-empty`, `workbench-card`, `workbench-card-handle`,
`workbench-card-photo`, `workbench-card-no-photo`, `workbench-card-name`,
`workbench-card-box`, `workbench-card-count`, `workbench-card-toggle`,
`workbench-mini` (a line of a group), `workbench-mini-name`,
`workbench-take-off` (the take-off zone), `workbench-empty`,
`workbench-no-results`, `workbench-error`, `workbench-save-error`,
`workbench-loading` (ADR-0013).

## Open questions

- Whether minis can be ordered by hand within a column.
- Whether the board gets a way to change the status with the keyboard.
- The recipe footer: its content and behavior come with the recipes.
- Whether the search and the filter are remembered across visits.
