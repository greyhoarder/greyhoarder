# Design system

The visual language of the client: color, type, spacing, shape and how
screens are composed. Where components live and which library builds them is
covered in [architecture-ui.md](architecture-ui.md); individual screens are
specified in [screens/](screens/README.md).

Values live as tokens (CSS variables) in `apps/client/src/styles.css`. This
guide names tokens and Tailwind scale steps, never raw values. Rules marked
as derived from an ADR change only through a new ADR; the visual choices
without such a mark may be refined as the design evolves.

## Principles

- **Calm and dense.** Dark, quiet surfaces; content and collection data come
  first, decoration last.
- **Gold means "done" or "do this".** The logo's shield is half painted gold,
  half grey plastic. The interface follows the same idea: grey for neutral
  and unfinished, gold for the primary action, focus and completed states.
- **One accent.** Gold is the only accent color. It is never used as
  decoration or for large surfaces.
- **Consistency over novelty.** A new screen reuses existing building blocks
  and patterns before inventing new ones.

## Color

Use only the semantic tokens below, through Tailwind classes such as
`bg-card` or `text-muted-foreground`.

| Token | Use |
|-------|-----|
| `background` / `foreground` | Page background and default text |
| `card` / `card-foreground` | Raised surfaces such as cards and dialogs |
| `muted` / `muted-foreground` | Subtle surfaces; secondary text, descriptions, hints |
| `primary` / `primary-foreground` | Gold: primary button, active and completed states |
| `ring` | Focus ring; same hue as `primary` |
| `border` / `input` | Card and field borders |
| `destructive` | Errors and destructive actions |

- No raw color values and no arbitrary color classes (`bg-[…]`).
- The logo files are a brand asset with fixed colors and are exempt.
- Every component works in the light and the dark theme. The app follows the
  system setting.

_(derived from [ADR-0011](adr/0011-ui-components-with-spartan-and-tailwind.md))_

## Typography

- **Display font:** Barlow Condensed, semibold, uppercase, widely tracked.
  Used only for the wordmark.
- **Text font:** not decided yet; until then the theme's default sans-serif
  applies.
- **Case:** sentence case for headings, labels and buttons ("Sign in", not
  "Sign In"). Only the wordmark is uppercase.
- **Hierarchy on a card:** title semibold at `text-2xl`; description
  `text-base` in `muted-foreground`; hints and helper text `text-sm` in
  `muted-foreground`.
- **Field labels** are `text-sm font-semibold`, also above controls that are
  no text field (status, factions, parts). The login and setup cards use
  `text-base` in medium weight.
- Use Tailwind's type scale; no arbitrary font sizes.

## Spacing and layout

- Use Tailwind's spacing scale; no arbitrary spacing values.
- Related elements sit closer together than unrelated ones: label and field
  closer than one field and the next.
- Inside a card: 20 px (`p-5`) for cards and tiles, also in grids; 16 px
  (`p-4`) for full-width rows of a list and the rows of a divided card.
- Between cards: 8 px (`gap-2`) stacked in a list, 16 px (`gap-4`) side by
  side in a grid or row, 24 px (`gap-6`) between the columns of a page.
- A section heading is `font-semibold` at the base size, 16 px (`gap-4`)
  above its content.
- Layouts of individual screens are specified in
  [screens/](screens/README.md).

## Forms

For every screen that adds or edits something. The login and setup are cards
of their own.

- **No card by default:** the fields stand directly on the page background,
  24 px (`gap-6`) apart, each label 8 px (`gap-2`) above its field.
- **A card only where it carries meaning:** something that unfolds (a search
  result with its form, a step of a recipe, an area of a scheme), or a side
  card with information beside the form.
- **Bottom bar** (`appBottomBar` in `shared/ui/bottom-bar/`): the actions of
  the form stand in one bar over the full width of the page: page background,
  a border above it, no card. It sticks to the bottom of the window while
  scrolling and on wide windows sits there also when the page is short; on
  phones it follows a short form. "Cancel" (`ghost`) and the primary button
  are on the right, in this order; a summary or a stepper is on the left.
- **In an unfolding card** the same row ends the card, with a border above
  it, and does not stick.
- **"Cancel"** is part of every form that saves with a button. It leads to
  where the back link leads; in an unfolding card it closes the card. Pages
  that save every change at once have none.

## Shape and elevation

- Corner radii come from the `--radius` token: cards one step rounder than
  controls (e.g. `rounded-xl` for cards, `rounded-lg` for inputs and
  buttons).
- Separate surfaces by color (`card` on `background`) and a subtle `border`,
  not by heavy shadows.

## Basic Components

- Build on the Spartan components in `shared/ui/helm/`. Change a variant
  there instead of overriding it at each use.
- **Buttons:** one primary (gold, filled) action per view; on the login and
  setup cards it is full width. Secondary actions use the `outline` or
  `ghost` variant.
- **Control size:** inputs, search fields, buttons and filter chips are
  `h-10` with `text-sm` text; icon-only buttons next to them are `size-10`.
  Small buttons inside a bar or a card may be smaller; a screen spec names
  any other exception.
- **Inputs:** a subtle `input` border and no fill of their own. Focus shows
  the gold `ring`. Errors appear below the field in `destructive` and mark
  the field.
- **Form errors** that belong to no single field (wrong credentials, server
  not reachable) appear in `destructive` directly above the form's primary
  button, in a bottom bar as its first line, and are announced to screen
  readers.
- **Password fields** have a show/hide toggle with an accessible label.
- **Cards** have a header with title and optional description.

## Iconography

- Not decided yet. Icons are outline style, used sparingly and never as the
  only carrier of meaning.

## Motion

- Short color, border and opacity transitions; no decorative animation.
- The only looping animation: a button whose request is running shows
  diagonal stripes drifting across it and a busy label ("Signing in…").
  It stays in its color instead of fading like a disabled button.
- Respect `prefers-reduced-motion`: the busy stripes stand still.

## Accessibility

- Meet WCAG AA contrast in both themes, including gold on dark surfaces.
- Every interactive element has a visible focus state.
- Every field has a visible label; icon-only buttons have an accessible
  name.

## Copy and tone

- English UI text: short, friendly, with a light hobby flavour; collection
  terms like "hoard" are welcome where they stay clear.
- Say what to do, not what went wrong in technical terms ("Enter a name",
  not "Field is required").
- The exact texts of a screen live in its spec in [screens/](screens/README.md).

## Enforcement

Planned, not set up yet: ESLint with `eslint-plugin-better-tailwindcss`
checks Angular templates (`.html` and inline templates in `.ts`) and
reports

- classes Tailwind does not know (`no-unknown-classes`);
- arbitrary values such as `bg-[…]` (`no-restricted-classes`).

The generated components in `shared/ui/helm/` are excluded, because they
use arbitrary values from upstream.

## Open decisions

- Text font
- Icon set
- Token values for the gold accent and the light theme
