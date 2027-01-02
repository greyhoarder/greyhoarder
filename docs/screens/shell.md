# Screen: Shell

- **Route:** every route behind the login; not the [login](login.md) or
  the [setup](setup.md)
- **Domain:** app level (`apps/client/src/app/shell/`)
- **Use cases:** [Sign in and out](../use-cases/sign-in-and-out.md),
  [Find out what was not saved](../use-cases/find-out-what-was-not-saved.md)
- **Related:** [Dashboard](dashboard.md),
  [ADR-0009](../adr/0009-sessions-with-redis.md)

## Purpose

The frame around every page of a signed-in user: the navigation between
the areas of the app, who is signed in, and signing out.

## Layout

On wide screens (`md` and up), a sidebar on the left on the `sidebar`
surface with a border to the page, the current page to its right. From top
to bottom in the sidebar:

1. Wordmark (logo and product name).
2. The main entries, stacked.
3. Settings and "Sign out", pushed to the bottom, in the style of the
   entries.
4. Below a border: the button that collapses or expands the sidebar, an
   icon only, on the right, in line with the locks of the entries;
   collapsed, on the axis of the icons.
5. The user row, a link to [Profile](profile.md): the user's picture, or
   the first letter of their name; the display name, or else the username;
   and the role.

The logo, the icons of the entries and the avatar share one vertical axis.

Above the page, in its column, the save-failed bars, one below the other:
each on a light `destructive` background with a border in `destructive`, an
alert icon, what was not saved in bold, the reason below it, and a button to
dismiss it at the end. They stick to the top while the page scrolls. Without
a failure there is nothing in their place.

Collapsed, the sidebar keeps only the logo, the icons and the avatar, on
that axis in the middle of a narrow sidebar; the labels, the product name,
username and role are hidden. Collapsing and expanding is a quick
animation of the width.

On narrow screens the sidebar becomes a bar above the page: wordmark, then
all entries and "Sign out" in one row that scrolls sideways, then the user
row. It cannot be collapsed there.

## Content

| Element | Text or content |
|---------|-----------------|
| Main entries | Dashboard, Hoard, Workbench, Painting, Armies |
| Bottom entry | Settings |
| Role | Admin / Member |
| Sign-out entry | Sign out |
| Collapse button (accessible name) | Collapse navigation / Expand navigation |
| Save-failed bar: what | Can't save the recipe “{name}”. · Can't save the scheme “{name}”. · Can't save the changes to {n} minis. — one: Can't save the changes to “{name}”. · Can't add the boxes. · Can't add the minis. · Can't add the user “{username}”. · Can't change the password. · Can't save your profile. |
| Save-failed bar: reason | Can't reach the server. · You are signed out. · Something was deleted in the meantime. · the reason the page itself would give, e.g. You already have a recipe with this name. · for any other refusal: The server did not accept it. · when the server itself fails: Something went wrong on the server. |
| Save-failed bar: button (accessible name) | Dismiss |

Each entry has an outline icon before its label.

## States

| State | When | What the user sees |
|-------|------|--------------------|
| Current entry | Its page is open | Entry on the accent background, icon in gold |
| Not available yet | The entry's screen does not exist | Entry dimmed with a small lock after its label (collapsed: on the corner of its icon), not a link; its tooltip and screen readers say "{label}: not available yet" (currently only Armies) |
| Collapsed | Collapse button pressed (wide screens only) | Only icons; each entry shows its label as a tooltip; the sidebar stays collapsed until it is expanded or the page is reloaded |
| Something not saved | Saving failed after the user had left the page | A save-failed bar above the page they are on, announced to screen readers, until they dismiss it or sign out; several failures each have their own |
| Signed out | "Sign out" pressed | The session ends and the user is taken to the [login](login.md). A page with something unsaved asks first; when the user stays, they stay signed in |

## Behavior

- The entries are a fixed list in the shell; an entry becomes a link once
  its screen exists.
- The current entry is marked for screen readers (`aria-current="page"`).
- The reasons of the save-failed bar are those of every screen: {reason}
  after something that was not saved or deleted, in a screen spec, is one of
  them.
- "Settings" opens [Settings](settings.md), the user row opens
  [Profile](profile.md).

## Test IDs

`shell-profile`, besides those of the entries, sign out and the collapse
button (ADR-0013); `shell-save-failed` and `shell-save-failed-dismiss` for
the save-failed bars.

## Open questions

- Whether the sidebar opens as a drawer on narrow screens instead of the
  bar.
- Whether the collapsed state is remembered across reloads.
- Whether Armies stays in the list before it is in scope.
