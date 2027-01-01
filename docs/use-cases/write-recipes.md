# Use case: Write painting recipes

- **ID:** RECIPES
- **Status:** Approved
- **Screens:** [Painting](../screens/painting.md),
  [Recipe](../screens/recipe.md), [Recipe form](../screens/recipe-form.md)
- **Domain rules:** none yet; the domain `painting` gets its doc with this
  use case. Paints come from the [catalog](../domains/catalog.md)

## Goal

The user writes down how they paint one surface, such as "Ork skin" or
"Old metal", as ordered steps with their paints and techniques, so they
can paint it the same way again months later.

## Not in scope

- Schemes, which give each area of a mini its recipe (skin, cloth, metal),
  and the button "New scheme": a use case of their own.
- Giving minis a recipe or a scheme, and showing it on the
  [workbench](work-on-the-workbench.md).
- Ticking off steps while painting.
- The paints the user owns, shopping lists and replacements from other
  brands.
- Sharing recipes with the household, and recipes that come with
  Greyhoarder.

## Requirements

### Requirement: Write a recipe

The system SHALL let the user save a recipe with a name and at least one
step, and keep the steps in the order the user gave them. A user MUST NOT
have two recipes of the same name, ignoring case.

#### Scenario: A new recipe (RECIPES-01)

- **Given** the user named a recipe "Ork skin" and gave it a basecoat, a
  wash and a layer, each with a paint
- **When** the user saves it
- **Then** "Ork skin" is in the list of recipes, and its page shows the 3
  steps in that order

#### Scenario: Name missing (RECIPES-02)

- **Given** a recipe with a step and without a name
- **When** the user saves it
- **Then** the user is told to give it a name, and nothing is saved

#### Scenario: No steps (RECIPES-03)

- **Given** a recipe with a name and without steps
- **When** the user saves it
- **Then** the user is told to add a step, and nothing is saved

#### Scenario: Name taken (RECIPES-21)

- **Given** the user has the recipe "Old metal"
- **When** the user saves another recipe as "old metal"
- **Then** the user is told that they already have a recipe of that name,
  and nothing is saved

### Requirement: Describe a step

The system SHALL let the user choose one technique per step, of Basecoat,
Wash, Layer, Blend, Glaze, Drybrush, Edge highlight, Sponge and Contrast
coat. A step SHALL have one or two paints, and MAY carry a note, which also
says where the paint goes when the technique does not.

#### Scenario: A note (RECIPES-05)

- **Given** a step Wash with a paint
- **When** the user enters the note "let it dry fully" and saves
- **Then** the step shows it on the page of the recipe

#### Scenario: A step without a paint (RECIPES-06)

- **Given** a step without a paint
- **When** the user saves the recipe
- **Then** the user is told which step needs a paint, and nothing is saved

### Requirement: Mix two paints

The system SHALL let a step mix two paints in a ratio of whole parts.

#### Scenario: A mix (RECIPES-07)

- **Given** a step with a contrast paint
- **When** the user adds a medium as its second paint, 2 parts to 1
- **Then** the step shows both paints and the ratio 2:1

### Requirement: Choose paints from the catalog

The system SHALL find the paints whose name, brand, range, kind or product
code contain every word of the search, ignoring case. It SHALL list all of
them by brand and range, and within a range by name, after the user's own
paints, which are listed by name as well. It SHALL show each with its
color, kind, brand and range. Without a search it SHALL list none. A paint
without a known color SHALL be shown as such, not in a made-up color.

#### Scenario: Own paints first (RECIPES-26)

- **Given** the user has the own paint "My gold", and the catalog has paints
  with "gold" in their name
- **When** the user searches for "gold"
- **Then** "My gold" is listed first, then the paints of the catalog by
  brand and range, down to the last one

#### Scenario: By name (RECIPES-08)

- **Given** the catalog has the wash "Agrax Earthshade" of the range Shade
- **When** the user searches for "agrax"
- **Then** it is found, shown as a wash of Citadel, Shade

#### Scenario: Same name in several ranges (RECIPES-09)

- **Given** the catalog has "Matt Black" in several ranges
- **When** the user searches for it
- **Then** each is listed with its own range

#### Scenario: Only one kind (RECIPES-10)

- **Given** the catalog has metallic and opaque paints with "gold" in their
  name
- **When** the user searches for "gold metallic"
- **Then** the metallic ones are listed, the opaque ones are not

#### Scenario: One range of a brand (RECIPES-27)

- **Given** the catalog has the range Base of Citadel
- **When** the user searches for "citadel base"
- **Then** every paint of that range is listed

#### Scenario: No known color (RECIPES-11)

- **Given** the catalog has no color for a paint
- **When** the user finds it
- **Then** it is marked as having no known color, and can be chosen

### Requirement: Paints the catalog does not have

The system SHALL let the user add a paint of their own with a name, a kind
and a color, and find it like the paints of the catalog. Only its owner
SHALL find it.

#### Scenario: An own paint (RECIPES-12)

- **Given** no paint is named "Grandpa's rust"
- **When** the user adds it as an own paint while choosing a paint
- **Then** the step uses it, and it is found for the next recipe

### Requirement: Change and delete own paints

The system SHALL let the user change the name, kind and color of their own
paints, and delete them after confirming. Recipes SHALL show a changed own
paint as it is now, and keep a deleted one as it was.

#### Scenario: A changed own paint (RECIPES-22)

- **Given** a recipe uses the user's own paint "Grandpa's rust"
- **When** the user changes its color
- **Then** the recipe shows it in the new color

#### Scenario: A deleted own paint (RECIPES-23)

- **Given** a recipe uses the user's own paint "Grandpa's rust"
- **When** the user deletes the paint and confirms
- **Then** it is no longer found when choosing a paint, and the recipe still
  shows it with its name, color and kind

### Requirement: Change a recipe

The system SHALL let the user rename a recipe and add, change, reorder and
remove its steps.

#### Scenario: Another order (RECIPES-13)

- **Given** a recipe with the steps basecoat, layer and wash
- **When** the user moves the wash before the layer and saves
- **Then** the page shows basecoat, wash and layer

### Requirement: Copy a recipe

The system SHALL let the user copy a recipe, so a variant doesn't start
from nothing. Changing the copy MUST NOT change the original.

#### Scenario: A variant (RECIPES-14)

- **Given** the recipe "Ork skin"
- **When** the user copies it, names the copy "Dark ork skin", changes a
  paint and saves
- **Then** both recipes are in the list, and "Ork skin" is as before

### Requirement: Delete a recipe

The system SHALL delete a recipe only after the user confirmed it.

#### Scenario: Deleting (RECIPES-15)

- **Given** the recipe "Old metal"
- **When** the user deletes it and confirms
- **Then** it is no longer in the list

### Requirement: Find a recipe

The system SHALL list the user's recipes by name with their paints, and
find them by their name and by the names of their paints.

#### Scenario: No recipes yet (RECIPES-16)

- **Given** the user has no recipes
- **When** the user opens the list
- **Then** the user is told so and can start the first one

#### Scenario: By paint (RECIPES-17)

- **Given** only the recipe "Old metal" uses "Leadbelcher"
- **When** the user searches the recipes for "leadbelcher"
- **Then** only "Old metal" is listed

### Requirement: Recipes belong to their user

The system MUST NOT show or change a recipe for anyone but its owner.

#### Scenario: Someone else's recipe (RECIPES-18)

- **Given** a recipe of anna
- **When** ben opens its address
- **Then** ben is told that it does not exist

### Requirement: Recipes outlast the catalog

The system SHALL keep showing a paint in a recipe when a later catalog no
longer has it.

#### Scenario: A paint is gone from the catalog (RECIPES-19)

- **Given** a recipe uses a paint that a new catalog no longer has
- **When** the user opens the recipe
- **Then** the step still shows the paint with its name, color and kind

### Requirement: Nothing is lost by leaving

The system SHALL ask before the user leaves a new or changed recipe without
saving it, and SHALL NOT ask when nothing was changed.

#### Scenario: Leaving a changed recipe (RECIPES-24)

- **Given** the user changed a recipe and did not save it
- **When** the user leaves the form, then chooses to stay
- **Then** the form is still open with everything entered

#### Scenario: Leaving without a change (RECIPES-25)

- **Given** the user opened a recipe to change it and changed nothing
- **When** the user leaves the form
- **Then** it closes without a question

### Requirement: Nothing is lost on failure

The system SHALL tell the user when a recipe can't be saved, and keep what
they entered.

#### Scenario: The server does not save (RECIPES-20)

- **Given** the server can't save
- **When** the user saves a recipe
- **Then** the user is told that it can't be saved right now, and
  everything entered stays

## Open questions

- Whether steps without a paint are useful, e.g. "let it dry" or "seal
  with varnish"; for now a note says so.
- What happens to minis and schemes that use a recipe when it is changed
  or deleted; decided with the use cases that connect them.
