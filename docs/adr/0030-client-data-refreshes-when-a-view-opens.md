# ADR-0030: Client data refreshes when a view opens

- **Status:** Proposed
- **Date:** 2026-12-30

## Context

ADR-0014 says where the client keeps data: a store holds one resource as
the server has it, shared by every view that shows it. It does not say when
a store loads. In practice each store loaded once and then lived as long as
the app. After switching accounts the next user saw the previous one's
hoard, and an open app never showed what changed on another device.

## Decision

- **Each view, when it opens, reloads the stores whose data it shows**, and
  no others. Until the answer arrives, it shows what the store has.
- **A store starts empty with every sign-in.**

Angular's `resource` does both: `reload()` keeps the value while loading,
and a changed parameter drops it.

### Alternatives considered

- **Each view loads its own data, without shared stores:** every change of
  view shows a loading state, and a list and its count elsewhere could
  disagree.
- **Refresh when the browser tab is shown again, polling, or push from the
  server:** also covers a view that stays open, but adds machinery that
  works without the user doing anything.

## Consequences

- Opening a view shows changes from other devices without a loading state.
- A view that stays open does not notice them; the last one to save wins.
- Opening a view costs one request for each store it shows.
- A new view has to reload its stores itself; nothing does it for it.
