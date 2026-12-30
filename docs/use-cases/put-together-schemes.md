# Use case: Put together painting schemes

- **ID:** SCHEMES
- **Status:** Approved
- **Screens:** [Painting](../screens/painting.md),
  [Scheme](../screens/scheme.md), [Scheme form](../screens/scheme-form.md),
  [Recipe](../screens/recipe.md)
- **Domain rules:** none yet; the domain `painting` gets its doc with
  [Write painting recipes](write-recipes.md)

## Goal

The user writes down how a whole mini is painted, such as "Goffs", by
giving each of its areas a recipe, so every mini of an army matches, also
those painted a year later.

## Not in scope

- Writing the recipes themselves:
  [Write painting recipes](write-recipes.md).
- Giving minis a scheme, how many minis use one ("On 18 minis"), and
  showing it on the [workbench](work-on-the-workbench.md): a use case of
  their own. Until then a scheme card leaves out the number of minis.
- Writing a new recipe right from the form of a scheme; the area stays
  without a recipe until then.
- Factions: a scheme has none. Minis have factions, and which ones use a
  scheme follows from its minis.
- Sharing schemes with the household, and schemes that come with
  Greyhoarder.

## Requirements

### Requirement: Put together a scheme

The system SHALL let the user save a scheme with a name and at least one
area, and keep the areas in the order the user gave them. A user MUST NOT
have two schemes of the same name, ignoring case.

#### Scenario: A new scheme (SCHEMES-01)

- **Given** the user named a scheme "Goffs" and gave it the area "Skin"
  with the recipe "Ork skin" and the area "Armour" with "Black armour"
- **When** the user saves it
- **Then** "Goffs" is in the list of schemes, and its page shows both
  areas in that order with their recipes

#### Scenario: Name missing (SCHEMES-02)

- **Given** a scheme with an area and without a name
- **When** the user saves it
- **Then** the user is told to give it a name, and nothing is saved

#### Scenario: No areas (SCHEMES-03)

- **Given** a scheme with a name and without areas
- **When** the user saves it
- **Then** the user is told to add an area, and nothing is saved

#### Scenario: Name taken (SCHEMES-20)

- **Given** the user has the scheme "Goffs"
- **When** the user saves another scheme as "goffs"
- **Then** the user is told that they already have a scheme of that name,
  and nothing is saved

### Requirement: Name the areas

The system SHALL let the user name an area freely, and SHALL suggest common
areas such as Skin, Armour, Metal, Cloth, Leather and Base, and those of
the user's other schemes. A scheme MUST NOT have two areas of the same
name, ignoring case.

#### Scenario: An area from another scheme (SCHEMES-04)

- **Given** the scheme "Goffs" has the area "Squig"
- **When** the user names an area in a new scheme
- **Then** "Squig" is suggested

#### Scenario: The same area twice (SCHEMES-05)

- **Given** a scheme with the area "Skin"
- **When** the user adds another area "skin" and saves
- **Then** the user is told that the area is there twice, and nothing is
  saved

### Requirement: Give an area its recipe

The system SHALL let the user choose one of their recipes for each area,
found by its name and the names of its paints. An area MAY have no recipe
yet, and SHALL then be shown as open.

#### Scenario: One recipe for several schemes (SCHEMES-06)

- **Given** "Goffs" uses the recipe "Ork skin"
- **When** the user chooses "Ork skin" in the scheme "Bad Moons" and saves
- **Then** both schemes show it, and the page of "Ork skin" lists both
  with their areas

#### Scenario: No recipe yet (SCHEMES-07)

- **Given** a scheme with the area "Base" without a recipe
- **When** the user saves it
- **Then** it is saved, and its page shows "Base" as still without a
  recipe

### Requirement: See everything a scheme needs

The system SHALL show on the page of a scheme each area with its recipe,
and every paint of its recipes once.

#### Scenario: Shared paints (SCHEMES-09)

- **Given** two recipes of a scheme use "Agrax Earthshade"
- **When** the user opens the scheme
- **Then** "Agrax Earthshade" is listed once among its paints

### Requirement: Schemes follow their recipes

The system SHALL show in a scheme the recipes as they are now. When a
recipe used in schemes is to be deleted, the system SHALL name these
schemes before the user confirms; afterwards their areas stay, without a
recipe.

#### Scenario: A changed recipe (SCHEMES-10)

- **Given** "Goffs" and "Bad Moons" use "Ork skin"
- **When** the user changes a paint of "Ork skin"
- **Then** both schemes show the new paint

#### Scenario: A deleted recipe (SCHEMES-11)

- **Given** "Goffs" uses "Old metal" for the area "Metal"
- **When** the user deletes "Old metal"
- **Then** the user is told that "Goffs" uses it, and after confirming,
  "Goffs" still has the area "Metal", without a recipe

### Requirement: Change, copy and delete a scheme

The system SHALL let the user rename a scheme and add, change, reorder and
remove its areas, copy it without changing the original, and delete it
after confirming. Its recipes MUST NOT be changed or deleted by this.

#### Scenario: Another order (SCHEMES-12)

- **Given** a scheme with the areas "Skin" and "Armour"
- **When** the user moves "Armour" before "Skin" and saves
- **Then** the page shows "Armour" first

#### Scenario: A variant (SCHEMES-13)

- **Given** the scheme "Goffs"
- **When** the user copies it, names the copy "Bad Moons", gives "Armour"
  another recipe and saves
- **Then** both schemes are in the list, and "Goffs" is as before

#### Scenario: Deleting (SCHEMES-14)

- **Given** the scheme "Goffs" uses the recipe "Ork skin"
- **When** the user deletes "Goffs" and confirms
- **Then** "Goffs" is no longer in the list, and "Ork skin" still is

### Requirement: Find a scheme

The system SHALL list the user's schemes by name with their areas and
recipes, and find them by their name and by the names of their recipes.

#### Scenario: No schemes yet (SCHEMES-15)

- **Given** the user has no schemes
- **When** the user opens the list of schemes
- **Then** the user is told so and can start the first one

#### Scenario: By recipe (SCHEMES-16)

- **Given** only "Goffs" uses "Black armour"
- **When** the user searches the schemes for "black armour"
- **Then** only "Goffs" is listed

### Requirement: Schemes belong to their user

The system MUST NOT show or change a scheme for anyone but its owner.

#### Scenario: Someone else's scheme (SCHEMES-17)

- **Given** a scheme of anna
- **When** ben opens its address
- **Then** ben is told that it does not exist

### Requirement: Nothing is lost by leaving

The system SHALL ask before the user leaves a new or changed scheme without
saving it, and SHALL NOT ask when nothing was changed.

#### Scenario: Leaving a changed scheme (SCHEMES-21)

- **Given** the user changed a scheme and did not save it
- **When** the user leaves the form, then chooses to stay
- **Then** the form is still open with everything entered

#### Scenario: Leaving without a change (SCHEMES-22)

- **Given** the user opened a scheme to change it and changed nothing
- **When** the user leaves the form
- **Then** it closes without a question

### Requirement: Nothing is lost on failure

The system SHALL tell the user when a scheme can't be saved, and keep what
they entered.

#### Scenario: The server does not save (SCHEMES-18)

- **Given** the server can't save
- **When** the user saves a scheme
- **Then** the user is told that it can't be saved right now, and
  everything entered stays
