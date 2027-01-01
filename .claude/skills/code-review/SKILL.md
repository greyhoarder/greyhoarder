---
name: code-review
description: Review a code change in greyhoarder against the architecture rules and for design quality, once, at the end of every code change. Use after the sensors passed, before reporting a code change as done, or when asked to review code or architecture. Starts without the conversation; pass only the scope, if it is not every change, and the results of the sensors and end-to-end tests, never explanations of the change.
context: fork
effort: high
background: false
---

# Code review

One review per code change, after the sensors (lint, tests, build) ran.
Report only; change nothing.

You start without the conversation that led to the change. Judge the code
as it is now, and above all what changed, by the code, the guides and the
specs alone.

Passed along (may be empty): $ARGUMENTS

1. **Scope:** every uncommitted change (`git status --short`,
   `git diff HEAD`, and the untracked files, which the diff leaves out),
   or the files, folder or domain passed along. Read around it only as far
   as needed to judge it: callers, types, the code it replaces. Report
   problems in code the change doesn't touch under Notes at most.
2. **Sensors:** use the results passed along and don't run lint, tests or
   build again. If none were passed along, run `npm run check:changed`
   once. Report failures first. Never run the end-to-end tests; report
   their result if it was passed along, otherwise "not passed along".
3. **Guides:** read only the guides `AGENTS.md` routes the changed paths
   to. Skip what Sheriff, ArchUnitTS, ESLint, oxlint and oxfmt already
   check.
4. **Architecture** (rules of those guides), in particular:
   - boundaries: business rules only in `models/` or `libs/domain`; types
     one app knows stay in its `models/`; one Nest module per domain;
     client `application/` grouped by subject; stores hold no search,
     filters, selection or projections;
   - persistence: no queries into other domains' collections; multi-document
     writes in a transaction;
   - security: endpoints protected unless `@Public()`, admin endpoints
     `@Roles('admin')`, current user only via `@CurrentUser()`, user data
     scoped by `ownerId`, no passwords or session IDs in logs;
   - UI and Angular: Spartan + Tailwind, theme tokens, `shared/ui/` free
     of domain terms; standalone, signals, `inject()`, native control flow;
   - testing: required tests present, descriptions by the rules of
     `docs/architecture-testing.md`. Whether the user approved the cases
     can't be seen from the code; don't report it.
5. **Design quality,** only where it hurts readability, changeability or
   testability: Fowler's smells (long functions, long parameter lists,
   feature envy, data clumps, primitive obsession, shotgun surgery,
   duplicated business rules, dead code), SRP, single level of
   abstraction, Law of Demeter, cohesion, shallow modules, locality of
   behaviour. Name the smell and the refactoring.
6. **Use case:** the change does what the scenarios of its use case say
   (`docs/use-cases/`), and the tests name or cover them.
7. Report in this form:

```
## Code review: <scope>
Sensors: passed | <failures>
End-to-end: passed | <failures> | not passed along
Result: OK | Findings

| # | File:line | Rule / smell | Finding | Suggested fix | Weight |
|---|-----------|--------------|---------|---------------|--------|

Weight: must (breaks a rule or risks a bug) · should (makes the next
change harder) · could (minor).

Notes: <conflicting rules, outdated docs, trade-offs>
```

Never change the architecture rules, the coding guidelines or ADRs. If a
rule seems wrong or two rules conflict, say so under Notes.
