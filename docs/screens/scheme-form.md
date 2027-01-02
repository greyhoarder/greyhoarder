# Screen: Scheme form

- **Route:** `/painting/schemes/new`, `/painting/schemes/:id/edit`
- **Domain:** `painting`
- **Use case:** [Put together painting schemes](../use-cases/put-together-schemes.md)
- **Related:** [Painting](painting.md), [Scheme](scheme.md),
  [Shell](shell.md)

## Purpose

Putting together a scheme from the user's recipes, or changing one.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. A back link with a left chevron; below it the title.
2. The name: a text field over the full width.
3. "Areas": one bordered card per area in one line: the drag handle of
   the [Workbench](workbench.md#layout), the name as a text field, the recipe as a field with its color bands, name and a chevron,
   and icon buttons to move the area up and down and to remove it. On
   narrow screens the two fields and the three buttons stack. At most one
   area is unfolded: below a border it shows the search over the user's
   recipes, the recipes found with their bands and number of steps, and
   "Leave without a recipe".
4. "Add an area", and beside it dashed chips with areas the scheme does
   not have yet: common ones, then those of the user's other schemes.
5. The [bottom bar](../design-system.md#forms): "Cancel" and the primary
   button "Save scheme", on the right.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | New scheme · Greyhoarder, Edit scheme · Greyhoarder |
| Back link | Schemes; when editing: {name} |
| Title | New scheme, Edit scheme |
| Name label | Name |
| Name placeholder | The army or unit, e.g. Goffs |
| Areas heading | Areas |
| Area placeholder | Area, e.g. Skin |
| Recipe field | {recipe}, or "Choose a recipe" |
| Recipe search placeholder | Search recipes or paints |
| Recipe found | {recipe} · {n} steps, "1 step" |
| No recipes found | No recipes match. |
| No recipes yet | You have no recipes yet. Save the scheme and add them later. |
| No recipe button | Leave without a recipe |
| Add button | Add an area |
| Suggested areas | + Skin · + Armour · + Metal · + Cloth · + Leather · + Base; + {area} of the other schemes |
| Form buttons | Cancel · Save scheme |
| Name missing | Give the scheme a name. |
| Name taken | You already have a scheme with this name. |
| No areas | Add at least one area. |
| Area name missing | Give the area a name. |
| Area twice | {area} is there twice. |
| Leave dialog | Leave without saving? |
| Leave text | What you changed in this scheme will be lost. |
| Leave buttons | Keep editing · Leave |
| Save failed | Can't save the scheme right now. Try again in a moment. |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| New | The form is opened for a new scheme | An empty name and one area without a name and recipe |
| Copy | Opened with "Copy" on a [scheme](scheme.md) | The title "New scheme" and everything of the copied scheme |
| Editing | The form is opened for a scheme | Its name and areas, all folded |
| Not found | No scheme of the user has this ID | As on [Scheme](scheme.md#states) |
| Choosing a recipe | The recipe field of an area pressed | The recipes below it, the chosen one ticked |
| Incomplete | "Save scheme" pressed with something missing or an area twice | The message below the field or the areas; nothing is saved |
| Name taken | The user has another scheme of that name | After "Save scheme", the name-taken message below the name; nothing is saved |
| Leaving | The form is left with something changed | The leave dialog, as on the [recipe form](recipe-form.md) |
| Saving | "Save scheme" pressed | The button shows the busy stripes and "Saving…" |
| Save failed | The server does not save | The save-failed message in `destructive` in the bar; everything entered stays |

## Behavior

- Any name can be typed for an area. At most 12 areas are suggested, those
  the other schemes have most often first after the common ones.
- Pressing a suggested area names the first area without a name and recipe, or
  adds one at the end. "Add an area" adds one without a name and puts the
  cursor into it.
- Choosing a recipe, or "Leave without a recipe", folds the area. The
  search ignores case and finds a recipe by its name and the names of its
  paints.
- An area is dragged by its handle, with the mouse or by touch. Its name
  and recipe follow the pointer; a dashed frame shows where it goes.
- The arrows move an area by one place. Removing one doesn't ask; nothing
  is final before saving.
- Saving opens the [scheme](scheme.md). "Cancel" and the back link lead
  back without saving.
- Who goes to another page while the scheme is being saved stays there. The
  leave dialog closes by itself once the scheme is saved, and they get where
  they wanted to go.
- Leaving a new or changed scheme asks first, as on the
  [recipe form](recipe-form.md#behavior).

## Accessibility

- The recipe field is a button that says whether it is unfolded.
- The recipes found are toggle buttons; the tick is not the only sign of
  the chosen one.
- Every icon button is named: "Move {area} up", "Move {area} down",
  "Remove {area}". Moving an area keeps the focus on
  its button and announces the new place.
- Messages about what is missing are announced, and the first field
  concerned gets the focus.

## Test IDs

`scheme-form-back`, `scheme-form-name`, `scheme-form-name-missing`,
`scheme-form-name-taken`, `scheme-form-leave-dialog`,
`scheme-form-leave-stay`, `scheme-form-leave-confirm`,
`scheme-form-area`, `scheme-form-area-handle`,
`scheme-form-area-preview`, `scheme-form-area-name`,
`scheme-form-area-recipe`, `scheme-form-area-up`,
`scheme-form-area-down`, `scheme-form-area-remove`,
`scheme-form-area-error`, `scheme-form-add-area`,
`scheme-form-suggested-area`, `scheme-form-no-areas`,
`recipe-picker-search`, `recipe-picker-result`, `recipe-picker-none`,
`scheme-form-cancel`, `scheme-form-save`, `scheme-form-save-error`
(ADR-0013).
