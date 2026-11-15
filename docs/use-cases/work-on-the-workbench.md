# Use case: Work through the workbench

- **ID:** WORKBENCH
- **Status:** Approved
- **Screens:** [Workbench](../screens/workbench.md), [Shell](../screens/shell.md),
  [Mini](../screens/mini.md)
- **Domain rules:** [hoard: Workbench](../domains/hoard.md#workbench),
  [hoard: Minis](../domains/hoard.md#minis),
  [hoard: Lists of minis](../domains/hoard.md#lists-of-minis)

## Goal

The user sees the minis they are working on as a board with one column per
status, and moves them from built to done by dragging them to the next
column.

## Not in scope

- Putting minis on the workbench: [PROGRESS](track-progress.md),
  [EDIT-MANY](edit-several-minis.md), [BUILD](build-minis.md).
- Minis on the sprue: they can't be on the workbench and are built on
  their [box](../screens/box.md).
- Painting recipes: a later use case. The cards of the board leave room
  for the paints of a recipe, but nothing about recipes is shown or stored
  yet.
- The section "On the workbench" of the
  [dashboard](../screens/dashboard.md).
- Changing the status without dragging, e.g. with the keyboard: on the
  [mini](../screens/mini.md) itself ([PROGRESS](track-progress.md)).

## Requirements

### Requirement: A column per status

The system SHALL show the user's minis on the workbench in the columns
Built, Primed, Painted and Done, each with the number of its minis, and
above them how many minis from how many boxes are on the workbench. Minis
that are not on the workbench MUST NOT be shown.

#### Scenario: Minis in their columns (WORKBENCH-01)

- **Given** a built Deff Dread and a primed Nob on the workbench, and a
  painted Boy that is not on the workbench
- **When** the user opens the workbench
- **Then** Built shows the Deff Dread and the count 1, Primed the Nob and
  the count 1, Painted and Done are empty with the count 0, and the Boy is
  not shown

#### Scenario: Nothing on the workbench (WORKBENCH-02)

- **Given** no mini is on the workbench
- **When** the user opens the workbench
- **Then** the user is told that the workbench is empty and that minis are
  put there from the hoard

### Requirement: Alike minis as a group

The system SHALL show minis of one column with the same name, factions and
parts as one group with their count, whatever their box, and list each of
them on its own when the group is opened.

#### Scenario: A group per status (WORKBENCH-03)

- **Given** 3 built Burna Boys and 1 primed Burna Boy on the workbench,
  alike but for their status
- **When** the user opens the workbench
- **Then** Built shows one group "Burna Boy ×3", Primed a single Burna Boy

#### Scenario: Opening a group (WORKBENCH-04)

- **Given** the group "Burna Boy ×3" in Built
- **When** the user opens it
- **Then** it lists its 3 minis, each with its box

### Requirement: Move minis by dragging

The system SHALL set a mini to the status of the column the user drags it
to, forwards or backwards, and save it at once. Dragging a group SHALL
move all its minis; a mini of an opened group SHALL be dragged on its own.

#### Scenario: One mini (WORKBENCH-05)

- **Given** a built Deff Dread on the workbench
- **When** the user drags it to Primed
- **Then** it is primed and shown in Primed, and the counts of both
  columns follow

#### Scenario: A whole group (WORKBENCH-06)

- **Given** the group "Burna Boy ×3" in Built
- **When** the user drags the group to Primed
- **Then** all 3 are primed and shown as a group in Primed

#### Scenario: One mini of a group (WORKBENCH-07)

- **Given** the opened group "Burna Boy ×3" in Built
- **When** the user drags one of its minis to Primed
- **Then** that mini is primed, and Built shows "Burna Boy ×2"

#### Scenario: Backwards (WORKBENCH-08)

- **Given** a painted mini on the workbench
- **When** the user drags it to Built
- **Then** it is built and shown in Built

### Requirement: Done ends the work

The system SHALL set a mini moved to Done to done, which takes it off the
workbench, and keep showing it in Done until the user leaves the
workbench. Moved out of Done while it is still shown, the mini SHALL be on
the workbench again.

#### Scenario: Done (WORKBENCH-10)

- **Given** a painted Nob on the workbench
- **When** the user drags it to Done
- **Then** it is done and shown in Done

#### Scenario: Coming back (WORKBENCH-11)

- **Given** the user moved a Nob to Done and left the workbench
- **When** the user opens the workbench again
- **Then** the Nob is not shown

#### Scenario: Done by mistake (WORKBENCH-12)

- **Given** a Nob the user just moved to Done, still shown there
- **When** the user drags it back to Painted
- **Then** it is painted and on the workbench, also after opening the
  workbench again

### Requirement: Take minis off the workbench

The system SHALL offer, while the user drags a mini or a group, a place
below the board that takes what is dropped there off the workbench,
keeping its status.

#### Scenario: Off the workbench (WORKBENCH-13)

- **Given** a primed Nob on the workbench
- **When** the user drags it to "Take off the workbench"
- **Then** it is no longer shown, and in the hoard it is still primed

### Requirement: Open a mini

The system SHALL open the [screen of a mini](../screens/mini.md) from its
card.

#### Scenario: To the mini (WORKBENCH-14)

- **Given** a Deff Dread on the workbench
- **When** the user clicks its name
- **Then** its screen opens, and going back returns to the workbench

### Requirement: Find minis on the workbench

The system SHALL narrow the board to the minis whose name or box contains
the search text, and to those of the chosen factions and the factions that
are part of them; the counts of the columns SHALL follow.

#### Scenario: Search (WORKBENCH-15)

- **Given** Burna Boys of the box "Burna Boyz" and a Deff Dread on the
  workbench
- **When** the user searches for "burna"
- **Then** only the Burna Boys are shown

#### Scenario: Faction (WORKBENCH-16)

- **Given** an Ork Nob and a Dark Angels Intercessor on the workbench
- **When** the user filters by Orks
- **Then** only the Nob is shown

#### Scenario: Nothing found (WORKBENCH-17)

- **Given** minis on the workbench, none matching the search
- **When** the user searches
- **Then** the user is told that nothing matches and can reset the search
  and the filter

### Requirement: The stored status on failure

The system SHALL show a mini in its stored column again when saving fails.

#### Scenario: The server does not save (WORKBENCH-18)

- **Given** the server can't save
- **When** the user drags a built mini to Primed
- **Then** the user is told that it can't be saved right now, and the mini
  is shown in Built again

## Open questions

- How the board is laid out on narrow screens (decided with the screen
  spec).
- Whether minis can be ordered by hand within a column; for now they are
  sorted by name.
- Whether the board also offers "Let leave the hoard" and "Delete".
- How recipes are shown on the cards once they exist.
