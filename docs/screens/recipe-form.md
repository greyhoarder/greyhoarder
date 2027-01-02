# Screen: Recipe form

- **Route:** `/painting/recipes/new`, `/painting/recipes/:id/edit`
- **Domain:** `painting`
- **Use case:** [Write painting recipes](../use-cases/write-recipes.md)
- **Related:** [Painting](painting.md), [Recipe](recipe.md),
  [Domain: catalog](../domains/catalog.md), [Shell](shell.md)

## Purpose

Writing down a recipe step by step, or changing one. The form shows what
each technique does and finds the paints, so a recipe is written in a
minute.

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. A back link with a left chevron; below it the title.
2. The name: a text field over the full width.
3. "Steps": one bordered card per step, at most one unfolded.
   1. Its head: the drag handle of the [Workbench](workbench.md#layout),
      number, the [surface](recipe.md#layout) after this step,
      technique, paints, a chevron; then two icon buttons to
      move the step up and down. Narrow screens leave out the surface
      and put the two buttons one above the other.
   2. Unfolded, below a border:
      1. "Technique": nine tiles, each with a small surface showing the
         technique in the color of the step's paint, and its name.
      2. "Paint": the chosen paint as a chip with swatch, name and a "×",
         next to it the dashed button "Mix in another paint"; with a second
         paint its chip after a "+", and a stepper for the parts of each
         paint. Below it the paint search.
      3. "Note": a text field over the full width that grows with its
         lines.
      4. "Remove step".
4. "Add a step": a dashed button over the full width.
5. The [bottom bar](../design-system.md#forms): "Cancel" and the primary
   button "Save recipe", on the right.

The **paint search** is built like the search of
[Add minis](add-minis.md#layout). From top to bottom:

1. The search field. Without a text there is nothing below it.
2. A muted label and the paints found, in a bordered list that scrolls, one
   group per range, the user's own first. The head of a group, brand and
   range, stays at the top while its paints scroll by. A line shows the
   swatch, the name, a check when it is the chosen paint, the product code
   (not on phones) and the kind. The no-paints or search-failed message
   takes the place of the label and the list.
3. The group "New paint" with a dashed chip to create a paint of one's own
   with the typed name, and a hint. The name, the kind, the color and
   "Create paint" then appear below the chip, and the paints found are
   hidden.

A paint of one's own has a pencil button at the end of its line. It unfolds
the same fields below the paint, then a hint and "Delete paint", "Cancel"
and "Save paint"; the list shows only this paint meanwhile.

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
| Mix button | Mix in another paint |
| Search placeholder | Name, brand, kind or code |
| Search (accessible name) | Search paints |
| List label | Matching paints |
| Number of paints (screen readers only) | {n} paints, "1 paint" |
| Group head | {brand} · {range}, or "Your own" |
| Paint found | {name}; {code}; {kind} |
| Paint without a color | {name} · no known color; clear paints have none, so nothing is said |
| No paints found | No paints match "{query}". |
| Search failed | Can't search the paints right now. Try again in a moment. |
| Loading more paints failed | Can't load more paints right now. Try again in a moment. |
| Create paint group | New paint |
| Create paint chip | Create “{typed name}” |
| Create paint hint | Becomes a paint of your own. |
| Create paint form | Name · Kind · Color · Create paint, while creating: Creating… |
| Change paint form | Name · Kind · Color · Delete paint · Cancel · Save paint, while saving: Saving… |
| Change paint hint | Changes show in every recipe that uses it. |
| Delete paint dialog | Delete {name} for good? |
| Delete paint text | You won't find it for new steps. Recipes that use it keep it as it is now. |
| Delete paint buttons | Cancel · Delete paint, while deleting: Deleting… |
| Leave dialog | Leave without saving? |
| Leave text | What you changed in this recipe will be lost. |
| Leave buttons | Keep editing · Leave |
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

## States

| State | When | What the user sees |
|-------|------|--------------------|
| New | The form is opened for a new recipe | An empty name and one unfolded step: a basecoat without a paint |
| Copy | Opened with "Copy" on a [recipe](recipe.md) | The title "New recipe" and everything of the copied recipe |
| Editing | The form is opened for a recipe | Its name and steps, the first one unfolded |
| Not found | No recipe of the user has this ID | As on [Recipe](recipe.md#states) |
| Not searching | The paint search is empty | Only the search field |
| Searching | Text in the paint search | The paints found, or the no-paints message. Until the server answers, the previous paints stay. The create chip can be pressed once the server has answered |
| Mixing | "Mix in another paint" pressed | The button is highlighted and the paint search focused; the next paint chosen is mixed in |
| Search failed | The server does not answer the paint search | The search-failed message instead of the paints; the create chip stays |
| Creating a paint | The create chip pressed | The fields for the own paint instead of the list, its name filled in |
| Changing a paint | The pencil of an own paint pressed | Only this paint in the list, its fields below it; the list is as high as they need |
| Deleting a paint | "Delete paint" pressed | The delete paint dialog; when the server does not answer, nothing is deleted and the delete-failed message appears in it |
| Incomplete | "Save recipe" pressed with a name, step or paint missing | The message below the name, below the steps or in the step, which unfolds; nothing is saved |
| Name taken | The user has another recipe of that name | After "Save recipe", the name-taken message below the name; nothing is saved |
| Leaving | The form is left with something changed | The leave dialog |
| Saving | "Save recipe" pressed | The button shows the busy stripes and "Saving…" |
| Save failed | The server does not save | The save-failed message in `destructive` in the bar; everything entered stays |

## Behavior

- Unfolding a step folds the open one. "Add a step" adds a layer without
  a paint at the end and unfolds it.
- The arrows move a step by one place; the first can't go up, the last
  can't go down.
- A step is dragged by its handle, with the mouse or by touch. Only its
  head follows the pointer, also when it is unfolded; a dashed frame shows
  where it goes. It stays unfolded or folded as it was.
- Removing a step doesn't ask; nothing is final before saving.
- The paint search ignores case and matches name, brand, range, kind and
  code; every word has to match, e.g. "citadel base" or "gold metallic".
- The server searches the paints. The list takes in 50 at a time, the next
  ones shortly before it is scrolled to its end. Another search starts at
  the top again.
- Choosing or creating a paint puts it into the step, in place of the
  step's own paint or, while mixing, as its second paint. It empties the
  search, so its results disappear.
- A mix starts at 1:1; each part goes from 1 to 9. Another second paint is
  chosen by removing the one there. Removing the first paint of a mix leaves
  the second one.
- An own paint is saved when it is created and found from then on, also
  when the recipe is not saved. The same goes for changing and deleting
  one.
- Typing in the search while an own paint is being changed folds its fields
  and drops what was not saved, without asking. Once "Save paint" was
  pressed, they stay until the server has answered, and when it does not
  save, they stay with the message.
- An own paint reaches its step also when the step is folded or the search
  emptied before the server has answered.
- When the server does not save an own paint, its fields stay with the step
  as they were sent: unfolded again, the step shows them with the message.
- A changed own paint shows at once in the steps of this form that use it.
  A deleted one is no longer found; it stays in them only when a saved
  recipe uses it, otherwise they are without a paint again.
- Saving opens the [recipe](recipe.md). "Cancel" and the back link lead
  back without saving.
- Who goes to another page while the recipe is being saved stays there. The
  leave dialog closes by itself once the recipe is saved, and they get where
  they wanted to go.
- Leaving a new or changed recipe asks first, also through the navigation
  and the browser's back button. When nothing was changed, or a change was
  undone, it does not ask. Closing the browser tab shows the browser's own
  question.

## Accessibility

- The head of a step is a button that says whether it is unfolded.
- The techniques are a radio group named "Technique", used with the arrow
  keys.
- The paints found are toggle buttons; the tick is not the
  only sign of the chosen paint.
- Choosing a paint moves the focus to its name in the step; removing one
  moves it to the paint search.
- The number of paints found is announced.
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
`recipe-form-step`, `recipe-form-step-handle`,
`recipe-form-step-preview`, `recipe-form-step-toggle`, `recipe-form-step-up`,
`recipe-form-step-down`, `recipe-form-moved`, `recipe-form-add-step`, `recipe-form-no-steps`,
`recipe-form-cancel`, `recipe-form-save`, `recipe-form-save-error`,
`step-technique`, `step-paint`,
`step-paint-remove`, `step-paint-missing`, `step-mix`, `step-ratio`,
`step-ratio-less`, `step-ratio-more`, `step-note`,
`step-remove`, `paint-search`, `paint-count`,
`paint-list`, `paint-group`, `paint-group-name`, `paint-result`, `paint-result-name`, `paint-none-found`,
`paint-search-error`, `paint-more-error`, `paint-create`, `paint-create-form`,
`paint-edit`, `paint-edit-form`, `own-paint-name`, `own-paint-kind`,
`own-paint-color`, `own-paint-submit`, `own-paint-cancel`,
`own-paint-delete`, `own-paint-error`, `paint-delete-dialog`,
`paint-delete-confirm`, `paint-delete-cancel`, `paint-delete-error`
(ADR-0013).
