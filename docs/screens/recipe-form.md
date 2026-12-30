# Screen: Recipe form

- **Route:** `/painting/recipes/new`, `/painting/recipes/:id/edit`
- **Domain:** `painting`
- **Use case:** [Write painting recipes](../use-cases/write-recipes.md)
- **Related:** [Painting](painting.md), [Recipe](recipe.md),
  [Domain: catalog](../domains/catalog.md), [Shell](shell.md)

## Purpose

Writing down a recipe step by step, or changing one. The form shows what
each technique does and finds the paints, so a recipe is written in a
minute and beginners learn the terms on the way.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. A back link with a left chevron; below it the title.
2. The name: a text field.
3. "Steps": one bordered card per step, at most one unfolded.
   1. Its head: number, the [surface](recipe.md#layout) after this step,
      technique with place, paints, a chevron; then two icon buttons to
      move the step up and down. Narrow screens leave out the surface
      and put the two buttons one above the other.
   2. Unfolded, below a border:
      1. "Technique": nine tiles, each with a small surface showing the
         technique in the color of the step's paint, and its name; below
         them the explanation of the chosen technique.
      2. "Paint": the chosen paint as a chip with a "×", then the dashed
         chip "Mix in another paint"; with a second paint its chip after a
         "+", and a stepper for the parts of each paint. Below them the
         paint picker.
      3. "Where" and "Note": two text fields side by side.
      4. "Remove step".
4. "Add a step": a dashed button over the full width.
5. A bar that stays at the bottom of the window: "Cancel" and the primary
   button "Save recipe", on the right.

The **paint picker** is a bordered box: the search field, the kinds of
paint as chips with their [swatch](painting.md#paint-swatches), the paints
found in a list that scrolls, and separated by a border a dashed chip to
create the typed name as a paint of one's own. It unfolds the name, the
kind, the color and "Create paint".

A paint of one's own has a pencil button at the end of its line in the
list. It unfolds the same fields below the paint, then a hint and "Delete
paint", "Cancel" and "Save paint"; the list shows only this paint
meanwhile.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | New recipe · Greyhoarder, Edit recipe · Greyhoarder |
| Back link | Recipes; when editing: {name} |
| Title | New recipe, Edit recipe |
| Name label | Name |
| Name placeholder | The surface, e.g. Ork skin or Old metal |
| Steps heading | Steps |
| Step without a paint | {technique} · No paint yet |
| Technique label | Technique |
| Paint label | Paint |
| Mix chip | Mix in another paint |
| Search placeholder | Search paints by name, brand or code |
| Kinds | Opaque · Metallic · Wash · Contrast · Ink · Dry · Texture · Clear |
| Paint found | {name}; {brand} · {range} · {code}; {kind} |
| Paint without a color | {brand} · {range} · {code} · no known color; clear paints have none, so nothing is said |
| Own paint found | {name}; Your own; {kind} |
| Search empty | Type a name, brand or code, or choose a kind. |
| No paints found | No paints match. |
| Search failed | Can't search the paints right now. Try again in a moment. |
| Create paint chip | Create “{typed name}” |
| Create paint hint | Becomes a paint of your own. |
| Create paint form | Name · Kind · Color · Create paint |
| Change paint form | Name · Kind · Color · Delete paint · Cancel · Save paint |
| Change paint hint | Changes show in every recipe that uses it. |
| Delete paint dialog | Delete {name} for good? |
| Delete paint text | You won't find it for new steps. Recipes that use it keep it as it is now. |
| Delete paint buttons | Cancel · Delete paint |
| Leave dialog | Leave without saving? |
| Leave text | What you changed in this recipe will be lost. |
| Leave buttons | Keep editing · Leave |
| Where label | Where |
| Where placeholder | All over, recesses, sharpest edges |
| Note label | Note |
| Note placeholder | Thinning, drying time, what to watch out for |
| Step buttons | Remove step · Add a step |
| Form buttons | Cancel · Save recipe |
| Name missing | Give the recipe a name. |
| Name taken | You already have a recipe with this name. |
| No steps | Add at least one step. |
| Paint missing | Choose a paint for step {n}. |
| Paint name missing | Give the paint a name. |
| Create paint failed | Can't create the paint right now. Try again in a moment. |
| Change paint failed | Can't save the paint right now. Try again in a moment. |
| Delete paint failed | Can't delete right now. Try again in a moment. |
| Save failed | Can't save the recipe right now. Try again in a moment. |

The techniques and their explanations:

| Technique | Explanation |
|-----------|-------------|
| Basecoat | Covers the whole area. Two thin coats rather than one thick one; let each dry. |
| Wash | Flows into the recesses and darkens them. Lift pools off with a damp brush, then let it dry completely. |
| Layer | Thin paint on the raised areas only. Leave the shade visible in the recesses. |
| Blend | Work two wet colors into each other, so no edge shows between them. |
| Glaze | Very thin, see-through coats that shift the color or smooth a transition. |
| Contrast coat | One generous coat over a light primer. It shades itself; lift pools before they dry. |
| Drybrush | Wipe the brush almost clean, then flick it across the texture. Only raised detail catches paint. |
| Edge highlight | A fine line along the sharpest edges, with the side of the brush. |
| Sponge | Dab with a torn bit of foam for chips, dirt and rust. Go easy. |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| New | The form is opened for a new recipe | An empty name and one unfolded step: a basecoat without a paint |
| Copy | Opened with "Copy" on a [recipe](recipe.md) | The title "New recipe" and everything of the copied recipe |
| Editing | The form is opened for a recipe | Its name and steps, the first one unfolded |
| Not found | No recipe of the user has this ID | As on [Recipe](recipe.md#states) |
| Searching | Text in the paint search, or a kind chosen | The paints found, at most 50; without any, the no-paints message. The create chip appears with a typed name |
| Search failed | The server does not answer the paint search | The search-failed message instead of the paints |
| Creating a paint | The create chip pressed | The fields for the own paint, its name filled in |
| Changing a paint | The pencil of an own paint pressed | Only this paint in the list, its fields below it |
| Deleting a paint | "Delete paint" pressed | The delete paint dialog; when the server does not answer, nothing is deleted and the delete-failed message appears in it |
| Incomplete | "Save recipe" pressed with a name, step or paint missing | The message below the name, below the steps or in the step, which unfolds; nothing is saved |
| Name taken | The user has another recipe of that name | After "Save recipe", the name-taken message below the name; nothing is saved |
| Leaving | The form is left with something changed | The leave dialog |
| Saving | "Save recipe" pressed | The button shows the busy stripes |
| Save failed | The server does not save | The save-failed message in `destructive` above the bar; everything entered stays |

## Behavior

- Unfolding a step folds the open one. "Add a step" adds a layer without
  a paint at the end and unfolds it.
- The arrows move a step by one place; the first can't go up, the last
  can't go down.
- Removing a step doesn't ask; nothing is final before saving.
- The paint search ignores case and matches name, brand, range and code.
  At most one kind narrows it; pressing the chosen kind again shows all.
- Choosing a paint makes it the paint of the step, or the second paint
  after "Mix in another paint". A mix starts at 1:1; each part goes from 1
  to 9. Removing the first paint of a mix leaves the second one.
- An own paint is saved when it is created and found from then on, also
  when the recipe is not saved. The same goes for changing and deleting
  one.
- A changed own paint shows at once in the steps of this form that use it.
  A deleted one is no longer found; it stays in them only when a saved
  recipe uses it, otherwise they are without a paint again.
- Saving opens the [recipe](recipe.md). "Cancel" and the back link lead
  back without saving.
- Leaving a new or changed recipe asks first, also through the navigation
  and the browser's back button. When nothing was changed, or a change was
  undone, it does not ask. Closing the browser tab shows the browser's own
  question.

## Accessibility

- The head of a step is a button that says whether it is unfolded.
- The techniques are a radio group named "Technique", used with the arrow
  keys; the explanation of the chosen one is announced.
- The kinds and the paints found are toggle buttons; the tick is not the
  only sign of the chosen paint.
- Moving a step keeps the focus on its button and announces the new place.
- Every icon button is named: "Move step {n} up", "Move step {n} down",
  "Remove {paint}", "Change {paint}", "One part {paint} more", "One part {paint} less".
- The dialogs start with the focus on the button that changes nothing.
- Messages about what is missing or taken are announced, and the first field
  concerned gets the focus.

## Test IDs

`recipe-form-back`, `recipe-form-name`, `recipe-form-name-missing`,
`recipe-form-name-taken`, `recipe-form-leave-dialog`,
`recipe-form-leave-stay`, `recipe-form-leave-confirm`,
`recipe-form-step`, `recipe-form-step-toggle`, `recipe-form-step-up`,
`recipe-form-step-down`, `recipe-form-add-step`, `recipe-form-no-steps`,
`recipe-form-cancel`, `recipe-form-save`, `recipe-form-save-error`,
`step-technique`, `step-technique-hint`, `step-paint`,
`step-paint-remove`, `step-paint-missing`, `step-mix`, `step-ratio`,
`step-ratio-less`, `step-ratio-more`, `step-place`, `step-note`,
`step-remove`, `paint-search`, `paint-search-hint`, `paint-kind`,
`paint-result`, `paint-none-found`, `paint-search-error`, `paint-create`, `paint-create-form`,
`paint-edit`, `paint-edit-form`, `own-paint-name`, `own-paint-kind`,
`own-paint-color`, `own-paint-submit`, `own-paint-cancel`,
`own-paint-delete`, `own-paint-error`, `paint-delete-dialog`,
`paint-delete-confirm`, `paint-delete-cancel`, `paint-delete-error`
(ADR-0013).

## Open questions

- Reordering by dragging, in addition to the arrows.
