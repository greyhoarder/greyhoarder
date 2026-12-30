# Screen: Painting

- **Route:** `/painting/recipes` and `/painting/schemes`, one per tab;
  `/painting` leads to the Recipes tab
- **Domain:** `painting`
- **Use cases:** [Write painting recipes](../use-cases/write-recipes.md),
  [Put together painting schemes](../use-cases/put-together-schemes.md)
- **Related:** [Recipe](recipe.md), [Recipe form](recipe-form.md),
  [Scheme](scheme.md), [Scheme form](scheme-form.md), [Shell](shell.md)

## Purpose

Finding how something is painted. The Recipes tab shows how single
surfaces are painted, such as "Ork skin". The Schemes tab shows how whole
minis are painted: a scheme gives each of their areas a recipe, such as
"Goffs".

## Layout

Inside the [shell](shell.md), one content column over the full width beside
the sidebar, from top to bottom:

1. Header: title and summary on the left; on the right "New recipe" and
   "New scheme" side by side on both tabs. The button of the open tab is
   the primary one, the other is outline.
2. Tab bar over the full width with a bottom border, as on the
   [hoard](hoard.md#layout): "Recipes" and "Schemes" as links to their
   routes, with their counts as badges, the active one underlined in gold.
3. The search field of the tab.
4. The cards of the tab.

### Recipes tab

The recipes as cards in a grid of one to four columns, depending on the
width. A card shows, from top to bottom:

1. The color bands: the steps of the recipe in their order, each in the
   color of its paint and the texture of the paint's kind. A band is as
   wide as its technique covers: a basecoat wide, an edge highlight narrow.
2. The name, and the number of steps on the right.
3. The paints as swatches, each paint once, in the order of the steps.

### Schemes tab

The schemes as cards in a grid of one to three columns. A card shows, from
top to bottom:

1. The name.
2. One line per area: its name, the color bands of its recipe and the name
   of the recipe. An area without a recipe has a dashed box instead of the
   bands.

### Paint swatches

The same swatch stands for a paint on every screen. Its outline and texture
tell the kind, also to those who can't tell the colors apart:

| Kind | Swatch |
|------|--------|
| Opaque | A filled circle |
| Metallic | A hexagon with light reflections |
| Wash | A drop, the lower half filled |
| Contrast | A circle with a light and a dark half |
| Ink | A filled drop with a highlight |
| Dry | A circle of horizontal strokes |
| Texture | A rough, speckled disc |
| Clear | A dashed circle with two strokes, without a color |

A paint without a known color is a dashed circle with a question mark, and
a hatched band.

## Content

| Element | Text or content |
|---------|-----------------|
| Browser tab title | Painting · Greyhoarder |
| Title | Painting |
| Summary | {n} recipes · {m} schemes, "1 recipe", "1 scheme" |
| Buttons | New recipe · New scheme |
| Tabs | Recipes {count} · Schemes {count} |
| Search placeholder | Recipes tab: Search recipes or paints; Schemes tab: Search schemes or recipes |
| Recipe card | {name} · {n} steps, "1 step" |
| Scheme card | {name} |
| Area | {area} · {recipe}, or "No recipe yet" |
| No recipes | No recipes yet. Write down how you paint something, so it looks the same next time. |
| No schemes | No schemes yet. A scheme gives each area of a mini its recipe, so a whole army matches. |
| Nothing found | No recipes match. / No schemes match. |
| Load failed | Can't load your recipes right now. Try again in a moment. / Can't load your schemes right now. Try again in a moment. |

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Recipes, Schemes | The user has some | The cards of the open tab |
| No recipes, No schemes | The user has none | The message in a dashed box instead of the search and the cards |
| Nothing found | Nothing matches the search | The nothing-found message instead of the cards |
| Load failed | The server does not answer | The load-failed message instead of the search and the cards |

## Behavior

- Recipes and schemes are sorted by name.
- The searches ignore case and work while typing. A recipe is found by its
  name and the names of its paints, a scheme by its name and the names of
  its recipes.
- A click anywhere on a card opens its [recipe](recipe.md) or its
  [scheme](scheme.md).
- The entry "Painting" of the [shell](shell.md) leads here.
- "New recipe" opens the [form of a recipe](recipe-form.md), "New scheme"
  the [form of a scheme](scheme-form.md).
- The browser's back button returns to the previous tab.

## Accessibility

- The bands and swatches are decorative; the names of the paints are there
  for screen readers.
- The name of the recipe or scheme is the link of its card, and the card
  shows its focus.
- The tabs are links in a navigation named "Painting"; the open one is
  marked as the current page.
- The number of cards found is announced to screen readers.

## Test IDs

`painting-summary`, `painting-new-recipe`, `painting-new-scheme`,
`painting-tab-recipes`, `painting-tab-schemes`, `recipes-search`,
`recipes-empty`, `recipes-none-found`, `recipes-load-error`,
`recipe-card-link`, `schemes-search`, `schemes-empty`,
`schemes-none-found`, `schemes-load-error`, `scheme-card-link`,
`paint-unknown-color` (ADR-0013).

## Open questions

- How many minis use a scheme is shown on its card once minis can be given
  one.
- An info screen that explains the kinds of paint.
