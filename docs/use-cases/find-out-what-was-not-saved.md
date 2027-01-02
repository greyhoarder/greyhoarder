# Use case: Find out what was not saved

- **ID:** NOT-SAVED
- **Status:** Approved
- **Screens:** [Shell](../screens/shell.md), and every screen that saves
- **Domain rules:** none

## Goal

When something can't be saved, the user finds out what it was and why, also
when they have moved on to another page in the meantime.

## Not in scope

- Getting back what was entered on a page the user has left.
- Saving again on its own once the server answers.
- Failures while loading or searching.
- Telling on the next page that a photo, an own paint, a change in the
  administration of accounts or deleting failed; only the page itself says
  so.

## Requirements

### Requirement: Say why something was not saved

Wherever the user is told that something was not saved or deleted, the system
SHALL name the reason: the server can't be reached, the user is signed out, or
the server refused it, for example because a name is taken. It SHALL say so
when the server gives no reason, and MUST NOT guess one.

#### Scenario: The server can't be reached (NOT-SAVED-01)

- **Given** the server is down
- **When** the user saves a recipe and waits
- **Then** the form says that the server can't be reached, and keeps
  everything entered

#### Scenario: Signed out meanwhile (NOT-SAVED-02)

- **Given** the user's session has ended
- **When** the user saves a recipe and waits
- **Then** the form says that they are signed out, and keeps everything
  entered

#### Scenario: The server fails (NOT-SAVED-03)

- **Given** the server answers with an error of its own
- **When** the user saves a recipe and waits
- **Then** the form says that something went wrong on the server, and keeps
  everything entered

### Requirement: Tell the user on the page they went to

When saving fails after the user has left the page, the system SHALL tell them
on the page they are on what was not saved and why, until they dismiss it or
sign out. This holds for recipes, schemes, changes to minis, adding boxes and
minis, adding accounts, the profile and changing the password.

#### Scenario: Left while saving (NOT-SAVED-04)

- **Given** the user saves the recipe "Old metal" and goes to the hoard before
  the server has answered
- **When** the server can't be reached
- **Then** the hoard shows that the recipe "Old metal" was not saved because
  the server can't be reached

#### Scenario: Refused after leaving (NOT-SAVED-05)

- **Given** the user has a recipe "Old metal", saves another one of that name
  and goes to the hoard before the server has answered
- **When** the server refuses it
- **Then** the hoard shows that the recipe was not saved because they already
  have one of that name

#### Scenario: Went on to another mini (NOT-SAVED-09)

- **Given** the user changes a mini and opens another one before the server
  has answered
- **When** saving fails
- **Then** the message names the first mini, and the one they are on shows no
  error

#### Scenario: Going on with a message open (NOT-SAVED-06)

- **Given** the user is told that something was not saved
- **When** they open another page
- **Then** the message is still there, until they dismiss it

#### Scenario: Several failures (NOT-SAVED-07)

- **Given** the user is told that a recipe was not saved
- **When** saving something else fails as well after they left its page
- **Then** both are shown, and each can be dismissed on its own

#### Scenario: Still on the page (NOT-SAVED-08)

- **Given** the user stays on the page while it saves
- **When** saving fails
- **Then** only the page itself says so

## Open questions

- None.
