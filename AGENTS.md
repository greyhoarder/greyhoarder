# AGENTS.md — greyhoarder

Greyhoarder is a self-hosted collection tracker for miniature wargamers. It
records which boxes you own, which minis came out of them, and where each
mini stands in the hobby pipeline: sprue → built → primed → painted → done.
A mini is one physical miniature.

The client is an Angular app that runs in the browser and is packaged for
desktop and mobile; the backend is a NestJS API. Both run as a Docker
Compose stack (server, MongoDB, Redis) on the user's own hardware, shared by
a household with local accounts.

**Current scope:** boxes, the minis they contain, per-mini hobby status, and
painting recipes and schemes. Army lists and rules data are out of scope for
good: the rules data of the games may not be used for legal reasons (DMCA).

## Architecture

Binding architecture rules live in `docs/`, the reasoning behind them in
[docs/adr/](docs/adr/README.md). Before changing code, read the guides that match
your task, and only those:

- **Any change to app or library code** (domains, folders, imports, Nest modules):
  [architecture-boundaries.md](docs/architecture-boundaries.md), and for code
  in one app also
  [architecture-boundaries-server.md](docs/architecture-boundaries-server.md)
  or [architecture-boundaries-client.md](docs/architecture-boundaries-client.md)
- **Writing or changing code**:
  [coding-guidelines.md](docs/coding-guidelines.md)
- **Schemas, queries, MongoDB, migrations**:
  [architecture-persistence.md](docs/architecture-persistence.md)
- **Accounts, login, sessions, guards, user-owned data, hosting**:
  [architecture-security.md](docs/architecture-security.md)
- **Angular code in the client**:
  [architecture-angular.md](docs/architecture-angular.md)
- **Components, templates, styling**:
  [architecture-ui.md](docs/architecture-ui.md)
- **Look and feel** (colors, typography, spacing, screen layout, UI text):
  [design-system.md](docs/design-system.md)
- **Working in a domain** (its terms, rules and data): its doc in
  [docs/domains/](docs/domains/README.md), if there is one
- **Building or changing a feature** (what a user can do): its use case in
  [docs/use-cases/](docs/use-cases/README.md); see "Workflow" below
- **Building or changing a screen**: its spec in
  [docs/screens/](docs/screens/README.md), if there is one
- **Writing or changing tests**:
  [architecture-testing.md](docs/architecture-testing.md)
- **Releases** (versions, breaking changes, commit types):
  [architecture-releases.md](docs/architecture-releases.md)

If a task conflicts with these rules, stop and ask. An architecture rule
changes only through a new ADR; the coding guidelines and the design system
change only with the user's agreement.

## Commands

Run from the repository root:

- `npm start`: client dev server
- `npm run build`: build all workspaces
- `npm test`: run all unit tests once
- `npm run lint`: lint all workspaces (ESLint in the client, oxlint in the
  server, Sheriff for module boundaries in both)
- `npm run check:specs`: list components without a spec file
- `npm run <script> -w @greyhoarder/client`: a single workspace's script

Never invent scripts; use only those defined in the `package.json` files.

## Workflow

A feature goes through these steps; each starts only after the user
approved the one before:

1. **Use case:** write or update its spec in `docs/use-cases/`.
2. **UI design:** write or update the screen specs in `docs/screens/`,
   and build only the look in the client (templates, styles, sample
   data), so the user can see it in the dev server. Design work ends
   here: no behavior, no tests.
3. **Tests:** propose test cases for the use case's scenarios
   (`write-tests` skill).
4. **Implementation:** write the approved tests, see them fail, then the
   code.
5. **End-to-end:** once the feature is done, run `npm run build` and
   `npm run e2e` once; where they can't run (no browsers, MongoDB or
   Redis), say so.
6. **Review:** run the `code-review` skill once and report its findings,
   with the end-to-end result.

A bug fix starts at step 3 with a test that reproduces the bug; a
refactoring skips to step 4 with the existing tests.

- Every code change gets the sensors: the stop hook runs build, lint and
  tests for the changed workspaces (`npm run check:changed`) whenever code
  changed. Fix what fails or report it; don't run them again by hand.
- Ask for approvals as a question with fixed options, so the answer is
  unambiguous.
- Don't add, remove or upgrade dependencies without asking.
- Don't commit or push unless asked.
- Every component needs tests, but write, change or delete a test case only
  after the user has approved that case (`write-tests` skill). Report a
  failing test instead of changing it to pass.
- Don't create, edit or supersede ADRs unless explicitly asked.
- Don't change Markdown files (`AGENTS.md`, `README.md`, `docs/`, skills)
  without asking first, even when a code change makes them outdated;
  point out what is outdated instead.
- Never read, change or create secrets or `.env` files.

## Language

- Code, comments, docs, ADRs and commit messages are in English.
- Reply to the user in the language they write in.
