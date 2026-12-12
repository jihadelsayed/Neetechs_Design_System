# Adoption guide: replacing local chrome with the shell

This guide covers finding F-04: every Neetechs application builds its own
header, sidebar and footer. It describes the steps and the per-app order; it
does **not** change any application. No consumer app was built or viewed in
this work, so the per-app notes come from the file survey in
[INVENTORY §3](./design-audit/INVENTORY.md), not from trying the migration.

## Where each concern is documented

| Concern | Document |
|---|---|
| Header configuration, menu modes, overrides | [header-configuration.md](./header-configuration.md) |
| Sidebar configuration and regions | [sidebar-configuration.md](./sidebar-configuration.md) |
| Footer configuration | [footer-configuration.md](./footer-configuration.md) |
| Composed shell, slots, aside | [app-shell-composition.md](./app-shell-composition.md) |
| Theme, density, branding | [appearance-and-theming.md](./appearance-and-theming.md), [brand-palette.md](./brand-palette.md) |
| Navigation engine | [navigation.md](./navigation.md) |
| Page templates | [page-templates.md](./page-templates.md) |
| Responsive, accessibility, RTL | [responsive-a11y-rtl-hardening.md](./responsive-a11y-rtl-hardening.md) |
| Angular entries (`@neetechs/angular/*`, `provideNeetechsShell`) | `Neetechs_SDK/packages/angular/README.md` |

## Steps for one application

1. Install the same `@neetechs/ui` version everywhere (see the version row below).
2. Angular apps: add `@neetechs/angular` and call `provideNeetechsShell({ ... })`
   once in the application config. React and other apps use the framework-free
   `ntMountAppShell`, `ntMountHeader`, `ntMountSidebar`, `ntMountFooter`.
3. Describe the menus as configuration (regions with defaults and per-app
   overrides). Custom actions are registered application callbacks; menu
   visibility is presentation only and never replaces backend authorization.
4. Replace the local header, sidebar and footer components one region at a
   time. Keep the app's own page content untouched.
5. Delete the local chrome styles that re-declare tokens, colors or radii. Keep
   only product branding through the brand configuration.
6. Check in LTR and RTL, light, dark and high contrast, at 320 px and at 200%
   text size, and with the keyboard only.

## Per-app notes (from the file survey, not from a migration)

| App | Framework | Notes |
|---|---|---|
| Neetechs_Apply, Neetechs_Billing | Angular 20.1 + SSR | Already use `.nt-app-shell` and `.nt-sidebar`; closest to the shell. Billing has the most hard-coded colors, so clean those after the chrome moves. |
| Neetechs_Analytics, Connect, Developer, Pay | Angular 20.3 | Already call `ntMountHeader`; move to `neetechs-header` and add sidebar and footer. Developer uses SSR: check hydration. |
| Neetechs_Cloud/frontend | Angular 20.3 | Local header, sidebar, footer; no shell classes yet. |
| Neetechs_Frontend, Myaccount | Angular 20.1 + SSR | Largest number of local header components and hard-coded colors; do after the simpler apps. Myaccount owns authentication: do not change its login flow. |
| Neetechs_devices | Angular 20.1 + SSR | Pinned to `@neetechs/ui` 0.2.0; upgrade to the shared version first. |
| Neetechs_AI | React 18 | Use the framework-free mount functions; there is no React adapter. |

The Angular 20.1 peer range was verified with a scratch app on Angular 20.1.0
and 20.3 (see the SDK changelog); no real application was built.

## Retirement items that need owner sign-off

These were recorded in the audit and are **not done**, because each deletes or
rewrites something the owner has not approved in this work:

- **F-21:** remove the tracked `src.zip` (a stale copy of `src`) and retire
  `todo.txt`, whose "Prompt 9–12" items overlap the roadmap.
- **F-22:** `CLAUDE.local.md` still says "No test runner, no linter"; the
  repository now has static gates, unit tests and Playwright suites. The
  Non-Negotiable Laws should stay; only the build-commands paragraph is stale.
- **F-14 (SDK docs website):** `Neetechs_SDK/docs/website/**` is 162 empty
  placeholder files, including token, theme and layout files that would become
  a second design system. Plan: when the site is built, import `@neetechs/ui`
  and `@neetechs/angular`, and delete the placeholder token, theme and layout
  files first. Nothing has been deleted.

## Known gaps carried out of the roadmap

- `ng-packagr` secondary entry build, a flattened `dist/neetechs-ui.css` and
  single-location CSS shipping (Phase 14) are not done; CSS ships from `src`
  and `dist`.
- The `*ntSlot` Angular directive and the promoted header example were not
  built; slots use the existing header, sidebar and footer slot directives.
- Icon registry (F-13), theme naming consolidation (F-07, F-08) and accent
  brand customization were not part of Phases 9–15.
- Real screen readers, physical devices and browsers other than the Playwright
  browser were not tested.
