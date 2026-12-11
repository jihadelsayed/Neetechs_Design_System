# Phase 1 design audit: findings

Audit date: 2026-12-11, `Neetechs_Design_System@5981154` (v0.4.1) and
`Neetechs_SDK@3356d00`. Every finding cites the source it was observed in.
Severity: **P0** blocks the framework goal or leaves `main` red, **P1** a
structural problem to fix during the roadmap, **P2** a quality or consistency
issue, **P3** hygiene.

## 1. Verification results

All commands were run locally on 2026-12-11. No source file was changed to make
them pass.

### `Neetechs_Design_System`

| Command | Result |
|---|---|
| `npm test` (chained gate) | **fails at its first step**, `check:tokens`, so the rest of the chain never runs. Each step was then run on its own: |
| `npm run check:tokens` | **FAIL**: 3 `undefined-token` errors, `src/shell/header/header.css:552,564,570` (`--nt-header-panel-shift`, `--nt-header-panel-max-height`) |
| `check:a11y`, `check:rtl`, `check:architecture`, `check:states`, `check:responsive`, `check:content` | pass |
| `npm run build` | pass |
| `check:docs` (121 code blocks), `check:api`, `check:header-types` | pass |
| `npm run check:package` | **FAIL**: packed size 451,033 B exceeds the 409,600 B budget |
| `npm run test:unit` | **FAIL**: 174/176 pass. Failing: `tests/appearance-architecture.test.mjs:230` (expects 10 primitive-backed `--nt-action-primary-bg` mappings, finds 9) and the semantic-architecture test (same 3 undefined tokens) |
| `npx playwright test` (16 specs) | **FAIL**: 223/228 pass, 5 fail reproducibly (re-run with `--workers=1`): `unified-header-material.spec.mjs:10` (dark, light: `backdrop-filter` is `none`, expected `blur(`), `unified-header-responsive.spec.mjs:50` (RTL mobile drawer), `:163` (1440px ltr/rtl `contextual=true`: notifications `.nt-header__control-label` hidden) |

### `Neetechs_SDK`

| Command | Result |
|---|---|
| `npm run check:structure` | pass |
| `npm run check:boundaries` | pass (152 modules) |
| `npm run check:exports` | pass |
| `npm run typecheck` | pass |
| `npm test` | pass, 162/162 |

Not verified: Angular consumer compilation of `templates/angular`, any
consumer app build, any visual check of a consumer app. The Angular reference
adapter in `docs/integrations/angular/` has a spec file, but nothing in this
repository runs it.

## 2. Findings

### P0: release health

**F-01. `main` (v0.4.1) fails its own gates.** Three regressions landed after
the last green state:

- `faa5560 fix(header): apply anchor-aware height and upward disclosure layout`
  introduced runtime custom properties set by `ntMountHeader.fitPanel()`
  (`src/shell/header/unified-header.controller.ts:52-72`) and consumed in
  `header.css:552-570`. The token checker does not know about runtime-only
  variables.
- `fae5d96 fix: centralize page layering and refresh obsidian product branding`
  replaced the dark-orange accent with literal hex values
  (`src/styles/appearance/accent.css:23-41`, for example `--nt-accent: #f59e0b`).
  That breaks the "semantic tokens only" law in `CLAUDE.local.md` §2 and the
  accent test. The same commit made `--nt-bg-header`/`--nt-glass-bg-strong`
  opaque in `src/styles/themes/dark.css`.
- The 5 Playwright header failures match those two header changes (opaque
  header with no blur; control labels hidden at 1440px when contextual actions
  are present).

*Fix:* declare runtime header properties with defaults (or add a documented
runtime-token allowlist in `scripts/check-design-tokens.mjs`); move the orange
accent values to primitives in `src/styles/tokens/color.css`; then decide
whether the opaque header and hidden labels are intended. If they are, update
the specs; if not, fix the CSS. *Acceptance:* `npm test` and `npx playwright test`
are green on `main`.

**F-02. Package exceeds its size budget (451 KB vs 400 KB).** Cause: CSS ships
twice. `exports` point to `src/**/*.css`, while `scripts/copy-assets.mjs` copies
every `.css` and `.md` into `dist/` too, and `files` also includes the whole
`docs/` folder (537 KB on disk, including React/Angular reference sources).
*Fix:* ship CSS from one location only. Either stop copying CSS to `dist/`, or
point exports at `dist/` and drop `src` from `files`. Exclude
`docs/integrations/**` sources and the audit docs from the tarball. (Adding
this `docs/design-audit/` folder raises `npm pack --dry-run` from 451 KB to
476 KB, because `files` includes all of `docs/`. Nothing was published.)
*Acceptance:* `check:package` passes with headroom, and `check:api` shows no
export path removed.

### P0: framework gaps

**F-03. The SDK Angular adapter has no UI.** `Neetechs_SDK/packages/angular/src/index.ts`
exports only providers, services and guards. The only Angular UI that exists is
the reference `docs/integrations/angular/nt-header.component.ts`, which is not
packaged. Result: none of the 11 consumers uses `@neetechs/angular`, and each
builds its own chrome (F-04). *Fix:* `@neetechs/angular/ui` entry point
([ARCHITECTURE.md §9](./ARCHITECTURE.md#9-angular-adapter-neetechsangularui)).

**F-04. Every app re-implements header, sidebar and footer.** INVENTORY §3:
10 Angular apps have 1–5 local header components, 6 have local sidebar
components, and all 11 have a local footer. No app uses `.nt-footer`; only Apply
and Billing use `.nt-app-shell`/`.nt-sidebar`. Example:
`Neetechs_Pay/src/app/layouts/pay-layout/sidebar/sidebar.component.scss` and
`Neetechs_Developer/.../sidebar/sidebar.component.scss` are near-identical
6-line files with raw `rem` values and `border: 1px solid currentColor`, so
they bypass the token system and the sidebar component. This is the main
source of visual drift across the ecosystem.

**F-05. Only the header is configuration-driven, and it has no extension
model.** `NtHeaderConfig` (`src/shell/header/unified-header.types.ts`) exists;
the sidebar (`src/behaviors/sidebar.ts`) and footer (`src/shell/footer/footer.css`)
are markup contracts with no types or renderer. Within the header:

- **Nesting is one level only.** `NtHeaderGroup.children` is `NtHeaderEntry[]`
  (links/actions), so nested submenus cannot be expressed. The sidebar CSS also
  styles a single group level (`sidebar.css:160-307`).
- **No append/prepend/replace/disable modes.** Apps must rebuild the full
  `navigation` array; `ntCreateEcosystemNavigation` returns a fixed list
  (`unified-header.ecosystem.ts:46-63`).
- **Slots are data, not injection points.** `NtHeaderSlots` accepts only a
  workspace group and extra entries (`unified-header.types.ts:99-104`); custom
  components cannot be injected.
- **`update()` destroys the host subtree.** `install()` calls
  `root.replaceChildren(...)` whenever markup differs
  (`unified-header.controller.ts:122-127`), so any content an adapter injected
  would be lost on every config change.

### P1: architecture and duplication

**F-06. Region CSS styles other regions' blocks.** Measured by selector
subject (script in this audit, see §3):

| File | Styles foreign blocks | Rules |
|---|---|---|
| `src/shell/app-shell/app-shell.css` | `.nt-sidebar*` | 29 |
| `src/shell/sidebar/sidebar.css` | `.nt-app-shell*`, `.nt-search-bar*` | 9 + 2 |
| `src/shell/header/header.css` | `.nt-navbar*`, `.nt-mobile-nav*`, `.nt-dropdown*`, `.nt-profile-menu*`, `.nt-avatar*`, `.nt-button` | 13 + 8 + 6 + 2 + 1 + 1 |

Header-context overrides of navbar/dropdown/profile-menu are legitimate
composition, but sidebar geometry split across `app-shell.css` and `sidebar.css`
means neither file can be changed safely alone. *Fix:* move sidebar rules
into `sidebar.css` under an `.nt-app-shell__sidebar .nt-sidebar` context
section; document header-context overrides as an explicit "composition" section.
Cross-cutting layers (`styles/accessibility.css`, `responsive.css`,
`high-contrast.css`) are intentional and are not counted as a problem.

**F-07. Theme naming disagrees across layers.** `NtThemeName` in
`src/types/index.ts:1` includes `'high-contrast'`, but `ThemePreference` in
`src/appearance/types.ts` is `system | light | dark` and contrast is a separate
axis (`data-nt-contrast`). `src/shell/sidebar/sidebar.css:823` and
`high-contrast.css` still match `[data-nt-theme='high-contrast']`, which the
controller never sets. Also duplicated types: `NtAccentName` and `NtAccentPreference`,
`NtDensityName` and `NtDensityPreference`. *Fix:* one source of truth in
`appearance/types.ts`; old names become deprecated aliases.

**F-08. Inconsistent public naming.** The rest of the package uses the `nt` prefix
(`ntCreateSidebar`, `ntMountHeader`), but most appearance functions do not
(`normalizeThemePreference`, `resolveTheme`, `applyThemeToDocument`,
`readThemeCookie`); `createDrawer` is an unprefixed alias of `ntCreateDrawer`
(`src/behaviors/drawer.ts:210`). *Fix:* add `nt`-prefixed aliases and deprecate
the old names. No removal before a major version.

**F-09. `ntRenderHeader` is one 70-line function with nine responsibilities**
(`src/shell/header/unified-header.ts:61-95`): brand, desktop nav, mobile nav,
account, choice menus, notifications, app switcher, actions, and outer frame.
Each new region feature makes it longer. *Fix:* split into sub-renderers (pure
functions per section) composed by a frame renderer. The output must stay
byte-identical, guarded by the existing unit tests.

**F-10. Domain modules ship inside the generic design system.**
`src/domain/calendar/*`, `src/domain/billing`, `src/domain/companies` and the
domain types `NtCalendarEventTone`, `NtBillingStatus`, `NtCompanyRole` in
`src/types/index.ts:47-66`. They are isolated in `domain/` and opt-in
(`./domain.css`), so this is acceptable. Keep them out of the shell and
framework layers, and never let them become dependencies of core components.

**F-11. The default brand logo is a remote URL.** `NT_HEADER_LOGO_URL =
'https://neetechs.com/logo%20-%20128.png'` (`unified-header.brand.ts:5`), while
the package ships `src/shell/header/assets/neetechs-logo.png`. Offline, CSP and
staging environments get a broken or cross-origin image. There is also no
dark/light logo variant. *Fix:* `NtBrandConfig.logo` with per-theme sources
that default to the packaged asset, and the remote URL kept as an opt-in.

**F-12. Hard-coded breakpoint in the header controller.** `matchMedia('(max-width: 64rem)')`
(`unified-header.controller.ts:18`) duplicates `src/styles/tokens/breakpoints.css`.
`ntCreateSidebar` already uses `ntViewportQuery('lg')`. *Fix:* use
`ntViewportQuery`.

**F-13. The icon system exists only inside the header.** It is a closed
12-icon registry in `unified-header.icons.ts`. Components use `.nt-icon`
classes but there is no shared icon set, so the sidebar and footer cannot
reference icons by name in configuration. *Fix:* promote it to `src/icons/` and
keep the header export as an alias.

### P1: SDK and packaging

**F-14. The SDK documentation website is an empty competing design system.**
All 162 files under `Neetechs_SDK/docs/website/` are 0 bytes, including
`_tokens.scss`, `_themes.scss`, `theme.service.ts` and layout header, sidebar
and footer components. If it is filled in as scaffolded, it becomes a second
design system. *Fix:* when the site is built, use `@neetechs/ui` and
`@neetechs/angular/ui`; delete the placeholder token, theme and layout files.
This needs an owner decision.

**F-15. Angular compatibility of the adapter.** `packages/angular` is built
with plain `tsc` (`package.json` `build`), which works only because nothing
uses decorators or templates. Shipping components needs the Angular compiler
(ng-packagr partial compilation). Peer range `@angular/core ^20.3.0` excludes
apps that declare `^20.1.0` (Apply, Billing, Frontend, MyAccount, devices),
although their lockfiles may already resolve to 20.3. *Fix:* use ng-packagr for
the `ui` entry and set the peer range to `^20.1.0`. Verify against one 20.1 app.

**F-16. Neetechs_devices pins `@neetechs/ui` 0.2.0** while every other app is on
0.4.1. It will not receive any framework work until it is upgraded.

### P2: visual consistency risks for existing apps

**F-17. App-level hard-coded colors.** Hex literals in app stylesheets:
Frontend 123, MyAccount 92, Billing 85, AI 35, Apply 11, devices 4. Theme,
accent and high-contrast changes will not reach those surfaces, so they will
diverge from the shell once the shell becomes configurable.

**F-18. Starter template overrides the design-system typography.**
`Neetechs_SDK/templates/angular/src/styles.scss:3` sets `body { font-family: system-ui }`
after importing `@neetechs/ui/styles.css`, and `app.component.scss` uses raw `rem`
sizes. New apps generated from the template start off-system.

**F-19. Changes to shared roles affect every consumer.** The dark-theme refresh
in `fae5d96` changed header and glass backgrounds in `dark.css` for all apps at
once, with no visual baseline outside this repository. The 6 committed
screenshots (`tests/browser/__screenshots__/`) cover patterns, shell, RTL and
account only. Header, sidebar, footer and form states have no visual baseline.

**F-20. Opt-in accessibility work is unevenly applied.** Modules without
`:focus-visible` that contain interactive affordances: `ai-approval-card`,
`ai-proposal-card`, `badge`, `tooltip`, `progress`, `skeleton`,
`description-list`, `content-state`, `loading-state`, `form-layout`,
`master-detail`, `page`, `profile-header`, `resource-card`, `workflow`,
`app-shell`, `content-frame`, `day-slice`. Several are non-interactive by
design (badge, progress, skeleton). `ai-approval-card`, `ai-proposal-card` and
`resource-card` contain actions and need a check. `table.css` and several
patterns have no `prefers-reduced-motion` block; the global
`styles/appearance/motion.css` covers them only through the `[data-nt-motion]`
and media fallback. `check:a11y` passes, so these are review items, not gate
failures.

### P3: hygiene

**F-21.** `src.zip` (1.5 MB, stale copy of `src`) is still tracked (open since
the 2026-11-15 audit, item 10). `todo.txt` is tracked and lists unfinished
"Prompt 9–12" work that overlaps this roadmap.
**F-22.** `CLAUDE.local.md` says "No test runner, no linter", which is out of
date: 11 gates, 176 unit tests and 228 browser tests exist.
**F-23.** `src/shell/index.css` imports `../components/drawer/drawer.css`,
which `components/index.css` also imports. Harmless in a bundler, but it
duplicates the rules when both `shell.css` and `components.css` are linked
directly.
**F-24.** Three compatibility CSS aliases (`modal`, `right-drawer`,
`workspace-switcher`) style their legacy class names inside the canonical files
(`dialog.css` 55 rules, `drawer.css` 22, `company-switcher.css` 68). This is
correct for compatibility, but they need a removal version in
`docs/migration.md`.

## 3. Method

- Read the source of every TS module in `src/shell/header/`, `src/behaviors/sidebar.ts`,
  `navigation.ts` (signatures), `src/appearance/*`, `src/localization`, `src/types`,
  entry CSS files, theme/token files, and the SDK Angular package and template.
- Ran a selector-ownership scan over all non-index CSS files. For each rule,
  it looked at the block of the selector subject and reported subjects from a
  different block (§F-06). It also ran a per-module scan for `:focus-visible`,
  `prefers-reduced-motion`, size modifiers, container queries and hex literals
  ([COMPONENT_MATRIX.md](./COMPONENT_MATRIX.md)).
- Consumer survey: grep over the `src/` folders of the sibling repositories (read-only).
- Limitations: consumer apps were not built or viewed; the numbers in F-04 and
  F-17 are file and literal counts, not visual diffs.
