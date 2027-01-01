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
5. **Design quality:** see "Design quality" below.
6. **Use case:** the change does what the scenarios of its use case say
   (`docs/use-cases/`), and the tests name or cover them.
   Where the code does something on purpose that no use case, screen
   spec, guide, ADR or comment explains, don't guess whether it is right:
   name it under "Undocumented decisions", with the place it belongs to.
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

Undocumented decisions: <what, and where it should be written down>, or "none"
Notes: <conflicting rules, outdated docs, trade-offs>
```

## Design quality

Look with Code Smells and the Refactoring Catalog (Fowler, 2nd edition)
and the principles below. Each is a judgment call: a smell says where to
look, not what to do. Report it only when it actually hurts readability,
changeability or testability here, and say how: what is hard to follow,
which likely change gets harder, what can't be tested. "It matches the
smell" is not a reason.

Weigh the refactoring as well: when it adds more than it takes away
(files, indirection, parameters), leave it out. A few findings that matter
are worth more than a complete list, and "OK" is a good result.

| Smells | Usual refactoring | Fine here |
|--------|-------------------|-----------|
| **Bloaters:** Long Function, Large Class (or component), Long Parameter List, Data Clumps, Primitive Obsession | Extract Function, Extract Class, Introduce Parameter Object, Replace Primitive with Object | Long but flat code that reads from top to bottom: a template, a schema, a mapping |
| **Change preventers:** Divergent Change, Shotgun Surgery | Split Phase, Extract Class, Move Function | A field that passes through protocol, mapper and schema: those are the layers |
| **Couplers:** Feature Envy, Insider Trading, Message Chains, Middle Man | Move Function, Hide Delegate, Remove Middle Man | Reading nested plain data; ports, adapters and use cases that are thin by design |
| **Dispensables:** Dead Code, Speculative Generality, Duplicated Code, comments that repeat or no longer match the code | Remove Dead Code, Inline Function, Extract Function | Two similar pieces of code: extract at the third, but a business rule at the second. Readonly types with pure functions beside them are how models are written here, not Data Classes |
| **Conditionals and state:** Repeated Switches, Flag Arguments, Temporary Field, Mutable Data | Replace Conditional with Polymorphism or a lookup, Remove Flag Argument, Replace Derived Variable with Query | A single `switch` or `@if` over a union |

Principles:

- **SRP (Martin):** a unit with more than one reason to change.
- **Single Level of Abstraction (Martin, Clean Code):** a function that
  mixes the steps of a use case with the details of one of them.
- **Cohesion Criteria (Constantine & Yourdon):** parts that are together
  only by chance, by kind or because they run at the same time.
- **Deep Modules (Ousterhout):** a shallow module, whose interface is as
  complex as what it hides; also the result of splitting too
  much ("classitis").
- **Locality of Behaviour (Gross):** behavior a reader has to collect from
  many files to understand one use case.
- **Law of Demeter (Lieberherr & Holland):** reaching through other
  objects' internals, `a.b().c().d()`.

They pull in different directions: splitting for SRP can cost depth and
locality. Say so when a finding trades one for another.

Name the smell or principle and the refactoring. A design finding weighs
at most "should"; "must" is for broken project rules and bugs.

Never change the architecture rules, the coding guidelines or ADRs. If a
rule seems wrong or two rules conflict, say so under Notes.
