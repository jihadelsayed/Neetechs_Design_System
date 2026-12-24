# Web ecosystem migration

One design system, one shared component architecture, many configurable app
structures. This file is the tracker: what each repository is, how far it has
moved, what blocks it and how to continue. Component usage lives in
[component-usage.md](component-usage.md); colours in
[brand-palette.md](brand-palette.md).

## Ownership

| Package | Owns |
| --- | --- |
| `@neetechs/ui` | Tokens, themes, CSS components, shell, header, sidebar, language menu and footer renderers |
| `@neetechs/angular` | Angular adapters for those renderers, navigation service, appearance service |
| `@neetechs/sdk` | API clients and platform contracts |
| `@neetechs/auth` | Sign-in, tokens and session. Not part of the redesign |
| The application | Routes, menu definitions, permissions, business logic, product screens |

A reusable visual problem is fixed in `@neetechs/ui`, never with a permanent
override in one application.

## Versions

| Package | On npm | In source | Note |
| --- | --- | --- | --- |
| `@neetechs/ui` | 0.4.3 | 0.5.0 | New palette, shell layouts, language menu, footer variants |
| `@neetechs/angular` | 0.2.0 | unreleased | Shell layouts and localized links. Accepts ui 0.4.2 and 0.5.0 |

**Registry adoption of 0.5.0 is blocked**: this machine is not signed in to npm
(`npm whoami` returns 401). Applications are therefore migrated to the shared
components in the published versions, and pick up the new look when they install
0.5.0. Packed 0.5.0 archives are used only for local qualification.

To release, signed in to npm:

```bash
npm ci && npm run build && npm run test:unit && npm run check:package
npm publish --access public
```

Then in `Neetechs_SDK`, follow `scripts/release/stage-release.mjs` and
`scripts/release/qualify-consumer.mjs` for `@neetechs/angular`.

## Status

"Migrated" means header, sidebar where there is one, language menu, account menu
and footer come from the shared packages and the replaced local files are gone.

| Repository | Kind | Status | Evidence or blocker |
| --- | --- | --- | --- |

## Not migrated, and why

| Repositories | Reason |
| --- | --- |
| Bookmarks, Documents, Forms, Browser, Bridge, Core, Desktop, Apply_Agent, Environment, OS | Native or desktop software |
| Backend, Security, MVC, Automation | Backend or infrastructure |
| AivoBlock, Mobile, Restaurant, Neetechs | Not a web application, or no code yet |
| Resume, Data, Policies | Angular 14 or 15. `@neetechs/angular` needs Angular 20.1, so a framework upgrade comes first |
| fix, DaySlice | Angular 19 and 21, outside the supported range `^20.1.0` |
| `*-package-prep`, `*-package-main`, `*-qualification` | Working copies of repositories already listed |
| jihad-portfolio, sydfix.se, coursework | Not Neetechs products |

## Migrating an application

1. Record tests, build size and screenshots.
2. Define the menu once and pass it to `<neetechs-sidebar>` or the header navigation.
3. Put `<neetechs-header>`, `<neetechs-sidebar>` and `<neetechs-footer>` directly inside `<neetechs-app-shell>`. A wrapper component hides them from the shell.
4. Keep saved preferences: move an old collapse key to `nt-sidebar:<id>:collapsed`.
5. Default accent is purple. A saved theme or accent always wins.
6. Delete the replaced files, then run tests and a production build.
