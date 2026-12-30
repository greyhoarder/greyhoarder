# Screens

One file per screen: what it is for, what it shows, its states and how it
behaves. Read the file of the screen you build or change; the general look
and feel is in [design-system.md](../design-system.md).

Screen specs describe the current target, not a decision record: they are
updated in place when the screen changes. Add new screens to the list
below.

| Screen | Route | Domain |
|--------|-------|--------|
| [Login](login.md) | `/login` | `auth` |
| [Setup](setup.md) | `/setup` | `auth` |
| [Dashboard](dashboard.md) | `/dashboard` | `dashboard` |
| [Hoard](hoard.md) | `/hoard/minis`, `/hoard/boxes` | `hoard` |
| [Box](box.md) | `/hoard/boxes/:id` | `hoard` |
| [Mini](mini.md) | `/hoard/minis/:id` | `hoard` |
| [Edit minis](edit-minis.md) | `/hoard/minis/edit` | `hoard` |
| [Add box](add-box.md) | `/hoard/add/box`, `/hoard/add/sprues` | `hoard` |
| [Add minis](add-minis.md) | `/hoard/add/minis` | `hoard` |
| [Add custom](add-custom.md) | `/hoard/add/custom` | `hoard` |
| [Workbench](workbench.md) | `/workbench` | `hoard` |
| [Painting](painting.md) | `/painting/recipes`, `/painting/schemes` | `painting` |
| [Recipe](recipe.md) | `/painting/recipes/:id` | `painting` |
| [Recipe form](recipe-form.md) | `/painting/recipes/new`, `/painting/recipes/:id/edit` | `painting` |
| [Scheme](scheme.md) | `/painting/schemes/:id` | `painting` |
| [Scheme form](scheme-form.md) | `/painting/schemes/new`, `/painting/schemes/:id/edit` | `painting` |
| [Profile](profile.md) | `/profile`, `/profile/password` | `auth` |
| [Settings](settings.md) | `/settings/general`, `/settings/users`, `/settings/users/add` | app level |
| [Shell](shell.md) | every route behind the login | app level |
| [Navigation error](navigation-error.md) | in place of any page that fails to open | app level |
