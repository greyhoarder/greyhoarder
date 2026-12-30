# Screen: Recipe

- **Route:** `/painting/recipes/:id`
- **Domain:** `painting`
- **Use cases:** [Write painting recipes](../use-cases/write-recipes.md),
  [Put together painting schemes](../use-cases/put-together-schemes.md)
- **Related:** [Painting](painting.md), [Recipe form](recipe-form.md),
  [Scheme](scheme.md), [Shell](shell.md)

## Purpose

Following a recipe at the painting table: which paint goes where, in which
order, and what to have at hand.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. A back link "Recipes" with a left chevron.
2. The name with the number of steps and paints below it; pushed to the
   right "Edit" (primary), "Copy" and an icon button to delete.
3. The color bands of the recipe, as on [Painting](painting.md#recipes-tab).
4. Two columns, the first twice as wide; stacked where there is no room:
   1. "Steps": one bordered card with a line per step: its number, the
      surface after this step, then the technique with the place, the
      paint with its [swatch](painting.md#paint-swatches) and kind, and the
      note. A mix shows both paints and their ratio instead of the kind.
   2. "Paints you need": one bordered card with a line per paint: swatch,
      name, brand and range, and the kind on the right. Below it "Used
      in": one bordered card with a line per scheme that uses the recipe,
      its name as a link and on the right the areas painted with it.

The **surface** is a cross-section of two raised plates with a recess
between them. It shows where the paint of each step so far ends up: a
basecoat covers everything, a wash gathers in the recess, a layer lies on
the plates, an edge highlight on their edges.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | Recipe · Greyhoarder |
| Back link | Recipes |
| Title | {name} |
| Summary | {n} steps · {m} paints, "1 step", "1 paint" |
| Buttons | Edit · Copy · Delete recipe (accessible name) |
| Steps heading | Steps |
| Step | {technique} · {place}; {paint} {kind}; {note} |
| Mixed step | {technique} · {place}; {paint} + {paint} {ratio, e.g. 2:1}; {note} |
| Paints heading | Paints you need |
| Paint | {name}; {brand} · {range}; {kind} |
| Own paint | {name}; Your own; {kind} |
| Uses heading | Used in |
| Use | {scheme}; {areas, separated by commas} |
| Not used | No scheme yet. |
| Delete dialog | Delete {name} for good? |
| Delete text | This can't be undone. When schemes use it, before that: Used in {schemes, separated by commas}; their areas stay without a recipe. While the schemes can't be loaded: Can't check right now which schemes use it. |
| Delete buttons | Cancel · Delete recipe |
| Delete failed | Can't delete right now. Try again in a moment. |
| Not found | This recipe does not exist. |
| Load failed | Can't load this recipe right now. Try again in a moment. |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Recipe | The recipe was loaded | The layout above |
| Not found | No recipe of the user has this ID | The back link and the not-found message in a dashed box |
| Load failed | The server does not answer | The back link and the load-failed message |
| Deleting | The delete button pressed | The delete dialog; its button shows the busy stripes until the server answers; when it does not, nothing is deleted and the delete-failed message appears in the dialog |

## Behavior

- "Edit" opens the [form](recipe-form.md) with this recipe.
- "Copy" opens the form for a new recipe, filled with everything of this
  one and the name "{name} copy". Nothing is saved before the user saves
  it there.
- Deleting asks first; afterwards the list of recipes opens.
- "Paints you need" lists each paint once, in the order of the steps, the
  second paint of a mix included.
- A paint is shown as it was when the recipe was saved, also when the
  catalog no longer has it.
- A recipe of someone else is not found.

## Accessibility

- The steps are an ordered list; their printed numbers are hidden from
  screen readers, which count the list.
- Bands, surfaces and swatches are decorative: technique, place, paint and
  kind are always there as text.

## Test IDs

`recipe-back`, `recipe-name`, `recipe-summary`, `recipe-edit`,
`recipe-copy`, `recipe-delete`, `recipe-step`, `paint-list-paint`,
`recipe-use`,
`recipe-unused`, `recipe-missing`, `recipe-load-error`, `recipe-delete-dialog`,
`recipe-delete-confirm`, `recipe-delete-cancel`, `recipe-delete-error`
(ADR-0013).

## Open questions

- Ticking off steps while painting; decided with the
  [workbench](workbench.md).
