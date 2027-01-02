# Screen: Box

- **Route:** `/hoard/boxes/:id`
- **Domain:** `hoard`
- **Use cases:** [Add photos to minis and boxes](../use-cases/add-photos.md)
- **Related:** [Hoard](hoard.md), [Domain: hoard](../domains/hoard.md),
  [Add box](add-box.md), [Mini](mini.md), [Shell](shell.md)

## Purpose

Everything about one box: what it was added from, how far its minis have
come, and the minis themselves. From here the user builds the minis on the
sprue, several at once, and changes the status of the built ones.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, as wide as the hoard, from top to bottom:

1. A back link "Boxes" with a left chevron, leading to the Boxes tab of the
   hoard.
2. The header:
   - left, the photo tile of [Mini](mini.md#layout), 112 × 112, with a
     box icon in place of the camera on the placeholder, and the photo
     picker and photo view of Mini with the box name as its title; test IDs as on Mini
     with `box-` in place of `mini-`. For a box that shares its photo
     with the boxes of its kit, both dialogs say so in a small line in
     `muted-foreground`: the picker below its hint, the photo view
     between the photo and its buttons;
   - middle, stacked: the box name as the title, followed by the progress
     badge; the kit line in `muted-foreground` with the kind icon of the
     [hoard](hoard.md#behavior) before it, followed by the "Edited"
     badge of the [hoard](hoard.md#content) for edited boxes; a smaller line with the
     factions and the date, followed by the box's number as a small muted
     round badge "#{n}" and the tags as small outlined badges;
   - right: "Take from the sprue" (primary) and the
     "⋮" button (outline, `size-10`) for the box menu. On narrow screens
     the buttons move below the middle column.
3. The progress, without a card: the label "Progress" in small
   `muted-foreground` text with the percentage on its right; the progress
   bar; below it a legend with one entry per status in pipeline order (on
   the sprue, built, primed, painted, done), each with a colored dot, the
   status in `muted-foreground` and its count, also 0, at the entry's
   right end. The entries have no surface of their own; they share the
   width in one row and wrap on narrow screens.
4. After minis were changed on [Edit minis](edit-minis.md), the changed
   bar of the [hoard](hoard.md#layout). While selecting, the selection
   bar of the [hoard](hoard.md#layout),
   sticking to the top when scrolling.
5. Two columns: on the left the built minis, below them the minis on
   the sprue and below those the gone minis (wide), on the right the kit
   card (narrow). When the content
   is narrower than about 720 px, the kit card moves below the minis.

**Minis**: the minis past the sprue. The heading "Minis" with their count,
Below it
one card per group, stacked with a small gap. A group holds the built
minis of the box with the same name, parts and factions; their status,
workbench place and whether a part is glued or swappable may differ, and
the card shows the parts of its first mini.

- Closed, a card shows on the left the name and below it the parts as
  small muted chips (the factions first when they differ from the box's);
  on the right a small progress bar of the group's minis, as the box's
  bar, with a legend below it of the statuses the group has, each a
  colored dot, the count and the status; then "×{count}", a chevron and
  the "⋮" button for the group's menu: "Leave the hoard…" and "Delete…",
  both for every mini of the group, as on the cards on the sprue but
  without a count stepper. Leaving opens the leave panel of
  [Mini](mini.md#layout) in the card; deleting asks as for selected minis.
- Opened, below a border, one line per mini of the group: the round
  check of the [hoard](hoard.md#layout), the mini's photo cut to a small
  square, or the placeholder, the name, the "Workbench" tag when the mini is on
  the workbench, and on the right a segmented control "Built · Primed ·
  Painted · Done" with the mini's status on the `muted` surface. The
  lines follow the group's order: furthest status first.

With minis of more than one army, the cards stand under an army heading
each: small and muted as the "Progress" heading, without a border,
"{army} · {count} minis",
the armies in the order of the kit's factions, others by name, minis
without a faction last under "No faction". A section with one army has no
heading, whatever the other section has.

**On the sprue**: the minis still on the sprue, below the built ones. The
heading "On the sprue" with their count; below it one card per row of alike minis
([domain](../domains/hoard.md#lists-of-minis)), at most one of them open. Under army headings as in "Minis".

- Closed, a card shows the name, "×{count}", a chevron and the "⋮"
  button for the row's menu. No status badge: on the sprue there is none.
- Opened by a click on its header, below a border, the build panel: the
  "Build as" and "Parts" sections of [Mini](mini.md#layout), with the part
  picker, for the minis of the row; at the bottom, after a border, the
  build line: the summary on the left; on the right the count stepper
  "− {n} + of {N}" (only for rows of more than one mini), the checkbox
  "Put on workbench" and the primary build button.
- Opened through the row menu, the leave or the delete panel of
  [Mini](mini.md#layout) in place of the build panel, each with the count
  stepper for rows of more than one mini.

**Gone**: the minis of the box that left the hoard, below the minis on the
sprue. The heading "Gone" with their count as a button with a chevron;
closed at first. Opened, one line per gone mini: the round check, the
name and, on its right in muted text, the departure ("Sold on {date}").

Cards on the sprue have no check: their alike minis are picked by the
count stepper.

**Kit card**, on the card surface, only for boxes added from a kit:

1. A small muted label; below it the kit's name with the year of its first
   release in muted regular weight, followed by the dashed "Not checked"
   badge for draft catalog kits; below that a muted line with
   manufacturer and product code.
2. A border, then a muted label and what the kit suggests, one row per
   slot as on the open kit card of [Add box](add-box.md#kit-card-open):
   the number of minis in a fixed column, the suggested names, and below
   them the parts as small muted chips, wrapping. Either-or kits show the
   either-or row first, as there. Rows of more than one army stand under
   army headings, as there.
3. A border, then a muted note that kits only suggest.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | {box name} · Greyhoarder |
| Back link | Boxes |
| Title | {box name} |
| Progress badge | Untouched / Started / Done / All gone / Empty |
| Kit line | {kit name} · {product code, if any}; "No kit" for boxes without one |
| Meta line | {factions} · added {date}, then the number badge #{number} |
| Buttons | Take from the sprue |
| Box menu button (accessible name) | More actions |
| Box menu | Add a mini to this box · Delete box… |
| Shared photo line | Photo picker: Shows on all your boxes of this kit. · Photo view: Shown on all your boxes of this kit. |
| Progress heading | Progress |
| Progress percentage | {n}% |
| Status legend | On the sprue / Built / Primed / Painted / Done, each with its count |
| Minis heading | Minis {count of built minis} |
| Selection bar, changed bar, delete dialog, empty boxes dialog | as in the [hoard](hoard.md#content) |
| Row check (accessible name) | Select {name} |
| Group card | {name}, {parts}; legend: {count} {status} per status the group has; ×{count} |
| Group toggle (accessible name) | {name} |
| Mini line | {name}, Workbench |
| Status control | On the sprue · Built · Primed · Painted · Done; group named "Status of {name}" |
| Sprue heading | On the sprue {count} |
| Sprue card | {name}, ×{count} |
| Sprue toggle (accessible name) | {name} |
| Row menu (accessible name) | More actions |
| Row menu | Leave the hoard… · Delete… |
| Build panel | "Build as" and "Parts" as on [Mini](mini.md#content) |
| Build summary | {n} of {N} alike minis becomes {name} with {parts}. — several: become; for a row of one mini: This mini becomes {name} with {parts}; otherwise as on [Mini](mini.md#content) |
| Name tile | as on [Mini](mini.md#content); when the chosen count is larger than what is left: Only {n} left in this box |
| Count stepper | − {n} + of {N}; buttons: One fewer, One more |
| Build checkbox | Put on workbench |
| Build button | Build mini · Build {n} minis; disabled until a name is chosen |
| Leave panel | as on [Mini](mini.md#content); several: Leave the hoard ({n}) |
| Delete panel | Delete this mini for good? · Delete {n} minis for good? |
| Gone heading | Gone {count} |
| Gone line | {name}; {reason} on {date} |
| Kit card label | Added from the kit |
| Kit name | {name} · {year}, as on [Add box](add-box.md#content) |
| Draft badge | Not checked |
| Release line | {manufacturer} · {product code}, leaving out the code when the kit has none |
| Suggestions label | The kit suggests |
| Slot row | {count}× · the suggested names joined with " or " · the parts |
| Kit note | Kits only suggest. Changing the kit never changes this box. |
| Edited badge | as in the [hoard](hoard.md#content) |
| No minis | No minis in this box. |
| Delete box dialog | Delete {box name} for good? |
| Delete box text | Its {n} built minis can stay in your hoard without a box, or be deleted with it, gone ones included. — one: Its built mini can stay in your hoard without a box, or be deleted with it. — none: leaves the sentence out. Then, when it has minis on the sprue: Its {m} minis on the sprue are deleted with it. — one: Its mini on the sprue is deleted with it. Then: This can't be undone. |
| Delete box buttons | Cancel · Keep built minis · Delete with minis; for a box without minis past the sprue: Cancel · Delete box |
| Delete box failed | Can't delete the box. {reason} |
| Delete from a card failed | Can't delete the minis. {reason} — one: Can't delete the mini. {reason} |
| Not found | This box isn't in your hoard. |
| Load failed | Can't load this box right now. Try again in a moment. |
| Kit failed | Can't load the kit right now. Try again in a moment. |
| Kit missing | The catalog no longer has this version of the kit. |
| Save failed | Your change was not saved. {reason} |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Loading | The box is loaded | The back link; skeletons in the shape of the header, the progress and three mini cards |
| Nothing built | Every mini of the box is on the sprue | No "Minis" section; "On the sprue" only |
| Group open | A group card's header was clicked | The card shows its minis, each with the status control |
| Sprue card open | A card on the sprue was clicked, or "Take from the sprue" pressed | The card shows its build panel; another open card on the sprue closes |
| Too many | The chosen count is larger than what is left for the chosen name | The chosen name tile's line in `destructive`: Only {n} left in this box; nothing is blocked |
| Building | The build button pressed | The button shows the busy stripes and "Building…" until the server answers |
| Leaving | "Leave the hoard…" chosen in a row menu | The card open with the leave panel; "Leave the hoard" disabled until a reason is chosen |
| Deleting | "Delete…" chosen in a row menu | The card open with the delete panel |
| Not selecting, Selecting, Selected, Only gone selected, Confirming delete, Deleting | as in the [hoard](hoard.md#states), for the lines of open group cards and of the opened "Gone" section | as in the hoard |
| Saving a status | A status of a mini was chosen | The control shows the chosen status at once; when the server does not answer, it shows the stored status again and the save-failed message appears above the minis, announced to screen readers |
| Box | The box is loaded | Header, progress, minis and, for boxes from a kit, the kit card |
| Without kit | The box was not added from a kit | "No kit" as the kit line; no kit card, the minis take the full width |
| All on the sprue | Every mini of the box is on the sprue | The progress badge "Untouched", 0%, an empty bar |
| Nothing left on the sprue | No mini of the box is on the sprue | "Take from the sprue" is not shown; no "On the sprue" section |
| Nothing gone | No mini of the box is gone | No "Gone" section |
| Empty | The box has no minis | The progress badge "Empty", no percentage, an empty bar; no "Minis", "On the sprue" or "Gone" section; the no-minis message in their place |
| Boxes emptied | The minis deleted from the box were its last, gone ones included | The empty boxes dialog of the [hoard](hoard.md#states) for this box |
| Deleting the box | "Delete box…" chosen in the box menu | The delete box dialog; the chosen button shows the busy stripes and "Deleting…" until the server answers; when it does not, nothing is deleted and the delete-box-failed message appears in the dialog |
| All gone | Every mini of the box is gone | The progress badge "All gone", no percentage, an empty bar; no "Minis" and no "On the sprue" section; the "Gone" section open |
| Not found | No box with this id in the user's hoard, also one of another user | The not-found message below the back link |
| Load failed | The server does not answer | The load-failed message in `destructive` below the back link, announced to screen readers |
| Kit failed | The server does not answer for the kit | The kit-failed message in muted text in place of the kit card |
| Kit missing | The catalog has no such version of the kit | The kit-missing message in muted text in place of the kit card |

## Behavior

- A click on a box in the Boxes tab of the [hoard](hoard.md), as card or
  table line and outside selection mode, opens this screen. The back link
  and the browser's back button return to the Boxes tab with its search,
  filters and view as they were.
- Progress, badge, percentage, bar and legend follow the
  [domain rule](../domains/hoard.md#boxes-and-kits) and the progress bar of
  the [hoard](hoard.md#behavior): derived from the minis that are not
  gone, never stored, minis on the sprue are the empty background of the
  bar. Groups, the minis on the sprue and the counts leave gone minis
  out.
- The groups are sorted by the furthest status of their minis, from done
  back to built, then by name; the minis of a group by status the same
  way. The minis on the sprue are sorted by name.
- Either-or names show a muted "or" as on the [hoard](hoard.md#behavior).
- **Photo:** as on [Mini](mini.md#behavior). The boxes of a kit share
  their photo ([PHOTOS](../use-cases/add-photos.md)): saving, changing
  and removing it here does so for every box of the kit, and a photo
  chosen on another box of the kit shows here. The shared photo line
  shows for these boxes only, not for sprues bought without their box
  and boxes without a kit, whose photo is their own.
- A click on a group card's header opens or closes it; all are closed at
  first.
- A click on a mini's line in an open group, outside selection mode, opens [Mini](mini.md)
  for that mini.
- Choosing a status in a mini's control saves it at once for that one mini
  ([domain](../domains/hoard.md)); "Done" takes it off the workbench. The
  mini stays in its group. Afterwards the group's bar and legend, the
  box's progress and its badge show the new state. "On the sprue" puts it
  back on the sprue ([domain](../domains/hoard.md#minis)): it leaves its
  group and the workbench and joins the row of its sprue name, keeping
  its parts, notes and factions.
- A click on the header of a card on the sprue opens or closes its build
  panel; all are closed at first, and opening one closes the others.
  "Take from the sprue" opens the first card on the sprue and moves the
  focus into it.
- **Building** works as on [Mini](mini.md#behavior): Build as, the
  preselected parts, the part picker and "Put on workbench" (ticked at
  first) behave the same, and nothing is saved until the build button.
  The count stepper goes from 1 to the number of minis in the row. The
  build button sets that many minis of the row to built with the chosen
  name, parts, notes and workbench place; the rest of the row stays on the
  sprue. Afterwards the card closes and the built minis appear in their
  group.
- The row menu offers "Leave the hoard…" and "Delete…". Each opens the
  card with its leave or delete panel, closing the others; "Cancel" closes
  the card and forgets what was chosen.
- **Leaving** works as on [Mini](mini.md#behavior) for as many minis of
  the row as the count stepper says; they move to "Gone".
- **Deleting** deletes as many minis of the row as the count stepper says;
  the box stays ([domain](../domains/hoard.md#boxes-and-kits)).
- When deleted minis were the box's last, gone ones included, here or on
  [Mini](mini.md#behavior), the empty boxes dialog asks whether to delete
  the box as well: "Delete box" deletes it and leads to the Boxes tab of
  the hoard; "Keep box" and Escape keep it, and the screen shows the
  empty box.
- A click on the "Gone" heading opens or closes the section; a click on a
  gone mini's line opens [Mini](mini.md) for that mini.
- **Selecting** works as in the [hoard](hoard.md#behavior), for the built
  minis in the group cards and the gone minis. In selection mode a click
  on a mini's line selects or deselects it instead of opening it; the
  status controls still work. The actions of the selection bar work as in the hoard; "Edit"
  opens [Edit minis](edit-minis.md) and leads back to the box.
- The kit card shows the kit as it was when the box was added: the version
  the box records. A newer version of a catalog kit never changes it.
- "Delete box…" opens the delete box dialog
  ([domain](../domains/hoard.md#boxes-and-kits)). "Delete with minis"
  deletes the box and all its minis for good, gone ones included; "Keep
  built minis" deletes the box and its minis on the sprue, gone ones
  included, and its other minis stay in the hoard without a box, with the
  box's kit; a box without minis past the sprue offers "Delete box", which
  deletes it with its minis on the sprue. Each
  leads to the Boxes tab of the hoard; "Cancel" and Escape close the
  dialog.
- "Add a mini to this box" has no function yet.

## Accessibility

- The box menu button has `aria-haspopup="menu"` and `aria-expanded`.
- The progress bar is an image named after the counts per status past the
  sprue, as in the hoard ("1 built, 4 primed, 1 painted").
- A group card's header is a button named after the group, with
  `aria-expanded` and `aria-controls` for its list of minis; the count is
  announced as "{count} minis", "1 mini".
- A group's progress bar is an image named after its counts, as the box's.
- A mini's status control is a group named "Status of {name}" of toggle
  buttons with `aria-pressed`.
- The header of each card on the sprue is a button named after its minis,
  with `aria-expanded` and `aria-controls` for its panel; its count is
  announced as for a group. The panels are named as on
  [Mini](mini.md#accessibility), and focus moves into them when they open
  and back to the row menu button when they close.
- Each gone mini's line is a button named after the mini.
- Each check is named after its mini ("Select Boy"); the selection bar
  and the dialogs are accessible as in the
  [hoard](hoard.md#accessibility); the delete box dialog is an alert
  dialog as well and opens with the focus on "Cancel".
- The "Gone" heading is a button with `aria-expanded` and
  `aria-controls` for its cards.
- The save-failed message is announced to screen readers.
- The not-found and load-failed messages are announced to screen readers.

## Test IDs

`box-back`, `box-changed`, `box-changed-dismiss`, `box-name`, `box-progress-badge`, `box-kit-line`, `box-meta`,
`box-number`, `box-photo-shared`,
`box-tag`, `box-take`, `box-menu`,
`box-add-mini`, `box-delete`, `box-percent`, `box-progress`, `box-status`,
`box-group`, `box-group-toggle`, `box-group-menu`, `box-group-leave`,
`box-group-delete`, `box-group-panel`, `box-group-progress`, `box-group-mini`,
`box-group-mini-open`, `box-group-mini-photo`, `box-group-status` (with `data-status`),
`box-sprue`, `box-sprue-toggle`, `box-sprue-panel`, `box-sprue-menu`,
`box-sprue-leave`, `box-sprue-delete`, `box-gone-toggle`, `box-gone`,
`box-group-mini-check`, `box-gone-check`,
`box-selection-bar`, `box-selection-count`, `box-selection-edit`,
`box-selection-leave`, `box-selection-delete`, `box-selection-menu`,
`box-select-all`, `box-select-done`, `box-delete-dialog`,
`box-delete-cancel`, `box-delete-confirm`, `box-delete-error`,
`box-empty-boxes-dialog`, `box-empty-boxes-keep`, `box-empty-boxes-delete`,
`box-empty-boxes-error`, `box-delete-box-dialog`, `box-delete-box-cancel`,
`box-delete-box-confirm`, `box-delete-box-keep-minis`, `box-delete-box-error`, `box-no-minis`,
`box-edited`;
inside an open card on the sprue the build, leave and delete panels carry
the test IDs of [Mini](mini.md#test-ids); `box-save-error`, `box-kit`,
`box-kit-draft`, `box-kit-slot`, `box-kit-error`, `box-kit-missing`, `box-loading`, `box-not-found`, `box-error` (ADR-0013).

## Open questions

- Whether boxes without a kit get a way to change their minis on the
  sprue.
- The leave page of the [hoard](hoard.md#open-questions), which replaces
  the leave panel of the cards on the sprue.
- Whether the kit card should say when the catalog has a newer version of
  the kit.
