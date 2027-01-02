# Screen: Scheme

- **Route:** `/painting/schemes/:id`
- **Domain:** `painting`
- **Use case:** [Put together painting schemes](../use-cases/put-together-schemes.md)
- **Related:** [Painting](painting.md), [Scheme form](scheme-form.md),
  [Recipe](recipe.md), [Shell](shell.md)

## Purpose

Seeing how a whole mini is painted: which recipe belongs to which area, and
every paint to have at hand.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. A back link "Schemes" with a left chevron.
2. The name; below it the number of areas and paints; pushed to the right "Edit" (primary), "Copy" and an icon button to
   delete.
3. Two columns, the first twice as wide; stacked where there is no room:
   1. "Areas": one card per area with the
      [color bands](painting.md#recipes-tab) of its recipe, and below them
      the area, the recipe and its number of steps. An area without a
      recipe is a dashed box without bands.
   2. "Paints you need": the paints of all recipes, as on
      [Recipe](recipe.md#layout).

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | Scheme · Greyhoarder |
| Back link | Schemes |
| Title | {name} |
| Summary | {n} areas · {m} paints, "1 area", "1 paint" |
| Buttons | Edit · Copy · Delete scheme (accessible name) |
| Areas heading | Areas |
| Area | {area} · {recipe} · {n} steps, "1 step" |
| Area without a recipe | {area} · No recipe yet |
| Paints heading | Paints you need |
| No paints | None before an area has a recipe. |
| Delete dialog | Delete {name} for good? |
| Delete text | Its recipes stay. This can't be undone. |
| Delete buttons | Cancel · Delete scheme |
| Delete failed | Can't delete right now. Try again in a moment. |
| Not found | This scheme does not exist. |
| Load failed | Can't load this scheme right now. Try again in a moment. |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Scheme | The scheme was loaded | The layout above |
| Not found | No scheme of the user has this ID | The back link and the not-found message in a dashed box |
| Load failed | The server does not answer | The back link and the load-failed message |
| Deleting | The delete button pressed | The delete dialog; its button shows the busy stripes and "Deleting…" until the server answers; when it does not, nothing is deleted and the delete-failed message appears in the dialog |

## Behavior

- A click anywhere on the card of an area opens its [recipe](recipe.md).
- "Edit" opens the [form](scheme-form.md) with this scheme.
- "Copy" opens the form for a new scheme, filled with everything of this
  one and the name "{name} copy". Nothing is saved before the user saves
  it there.
- Deleting asks first; afterwards the Schemes tab opens.
- "Paints you need" lists each paint once, in the order of the areas and
  their steps.
- The recipes are shown as they are now.
- A scheme of someone else is not found.

## Accessibility

- The areas are a list with a heading each; the recipe is the link of its
  card, and the card shows its focus.
- The bands and swatches are decorative.

## Test IDs

`scheme-back`, `scheme-name`, `scheme-summary`, `scheme-edit`,
`scheme-copy`, `scheme-delete`, `scheme-area`, `scheme-area-recipe`,
`paint-list-paint`, `scheme-missing`, `scheme-load-error`,
`scheme-delete-dialog`, `scheme-delete-confirm`, `scheme-delete-cancel`,
`scheme-delete-error` (ADR-0013).

## Open questions

- Which minis use the scheme; shown once minis can be given one.
