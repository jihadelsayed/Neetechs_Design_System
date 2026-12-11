# Phase 1 design audit: inventory

Audit date: 2026-12-11. Read-only inventory of the UX/UI layer of the Neetechs
ecosystem, taken from source rather than READMEs.

| Repository | Commit audited | Working tree |
|---|---|---|
| `Neetechs_Design_System` (`@neetechs/ui` 0.4.1) | `5981154` (`release-v0.4.1`) | clean |
| `Neetechs_SDK` (workspace, private) | `3356d00` | 2 pre-existing uncommitted files (`package-lock.json`, `packages/cli/bin/neetechs.mjs`), not part of this audit and left untouched |

The earlier audits are still valid history and are not repeated here:
[design-system-baseline-audit.md](../design-system-baseline-audit.md) (2026-07-13),
[design-system-audit.md](../design-system-audit.md) (2026-11-15) and the
progress tracker [NEETECHS_UI_UPGRADE_PLAN.md](../NEETECHS_UI_UPGRADE_PLAN.md).
This audit looks at one new question: can `@neetechs/ui` become a complete,
configurable application framework (shell plus independent components) for
every Neetechs app?

Companion documents: [FINDINGS.md](./FINDINGS.md),
[ARCHITECTURE.md](./ARCHITECTURE.md), [COMPONENT_MATRIX.md](./COMPONENT_MATRIX.md),
[IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md).

## 1. `Neetechs_Design_System` (`@neetechs/ui`)

A CSS-first, framework-independent package. ESM only, `"sideEffects": ["**/*.css"]`,
TypeScript `strict` + `exactOptionalPropertyTypes` (`tsconfig.json`).

### 1.1 Source layout

| Area | Path | Files | What it contains |
|---|---|---|---|
| Foundations | `src/styles/` | 26 CSS (+ index) | tokens, themes, appearance axes, reset, base, utilities, motion, accessibility, responsive, localization |
| Shell | `src/shell/` | 7 CSS + 8 TS + 1 PNG | app shell, header, navbar, mobile nav, sidebar, footer, content frame; unified header renderer/controller |
| Components | `src/components/` | 37 CSS | primitive UI components |
| Patterns | `src/patterns/` | 19 CSS | composed page and workflow patterns |
| AI | `src/ai/` | 7 CSS | AI-specific surfaces |
| Domain | `src/domain/` | 9 CSS | calendar (6), billing, companies |
| Behaviors | `src/behaviors/` | 19 TS | framework-free DOM controllers (79 exported functions/constants) |
| Appearance | `src/appearance/` | 7 TS | theme/accent/density/contrast/motion preference, cookie, cache, pre-paint bootstrap |
| Localization | `src/localization/index.ts` | 1 TS | `Intl` formatters (number, currency, date, range, relative, list) |
| Types | `src/types/index.ts` | 1 TS | shared unions (sizes, tones, placement, states) and controller interfaces |

### 1.2 Design tokens

| File | Contents |
|---|---|
| `src/styles/tokens/color.css` | primitives: gray (13 steps), brand blue, AI lavender, orange, blue, green, purple, red, amber, etc. |
| `src/styles/tokens/spacing.css`, `radius.css`, `typography.css`, `elevation.css`, `motion.css`, `z-index.css`, `breakpoints.css` | scale tokens |
| `src/styles/tokens/compatibility.css` | 26 deprecated aliases (for example `--nt-bg-muted`, `--nt-shadow-card`, `--nt-z-overlay`) |

307 distinct primitive/scale custom properties are declared in `src/styles/tokens/*`.
Semantic roles are declared per theme: `dark.css` 168, `light.css` 168,
`high-contrast.css` 217 (it also carries forced-colors and reduced-transparency
overrides).

### 1.3 Theme and appearance system

| Axis | CSS hook | Source | Values |
|---|---|---|---|
| Theme | `[data-nt-theme]` | `src/styles/themes/dark.css` (also `:root` default), `light.css` | `dark`, `light`; `system` is resolved in JS |
| Contrast | `[data-nt-contrast='high']`, `@media (prefers-contrast: more)`, `@media (forced-colors: active)` | `src/styles/themes/high-contrast.css` | `normal`, `high` |
| Accent | `[data-nt-theme][data-nt-accent]` | `src/styles/appearance/accent.css` | `orange`, `blue` (default), `green`, `purple`, `neutral` |
| Density | `[data-nt-density]` | `src/styles/appearance/density.css` | `compact`, `comfortable` (default), `spacious` |
| Motion | `[data-nt-motion]`, `prefers-reduced-motion` | `src/styles/appearance/motion.css` | `full`, `reduced` |
| Transparency | `prefers-reduced-transparency` | `high-contrast.css` | |

JS: `src/appearance/theme-controller.ts` (`AppearanceController`, `ThemeController`,
`applyThemeToDocument`), `preference.ts` (normalizers, `resolveTheme`), `cookie.ts`
(`nt_theme` cookie), `cache.ts` (localStorage keys and legacy migration),
`inline-bootstrap.ts` (`ntAppearanceBootstrapScript()` pre-paint script).
Source-of-truth order: backend > cookie > cache > system > default.

### 1.4 Shell (application chrome)

| Element | CSS | JS | Configuration model |
|---|---|---|---|
| App shell grid | `src/shell/app-shell/app-shell.css` (438 lines) | none (uses `ntCreateSidebar`) | modifiers only: `--collapsed`, `--offcanvas`, `--dock-tablet`, `--glass`, `--inset`, `--layered`, `--connected` |
| Header | `src/shell/header/header.css` (636 lines) | `unified-header.ts` (renderer), `unified-header.controller.ts` (`ntMountHeader`), `.types.ts`, `.brand.ts`, `.ecosystem.ts`, `.account.ts`, `.preferences.ts`, `.icons.ts` | typed `NtHeaderConfig`, the only config-driven region |
| Navbar | `src/shell/navbar/navbar.css` | `ntCreateNavbar` in `src/behaviors/navigation.ts` | markup contract |
| Mobile nav | `src/shell/mobile-nav/mobile-nav.css` | `ntCreateMobileNav` in `src/behaviors/navigation.ts` | markup contract |
| Sidebar | `src/shell/sidebar/sidebar.css` (924 lines) | `ntCreateSidebar` in `src/behaviors/sidebar.ts` | markup contract only, no renderer or config type |
| Footer | `src/shell/footer/footer.css` (257 lines) | none | markup contract only |
| Content frame | `src/shell/content-frame/content-frame.css` | none | modifiers `--narrow/--wide/--full/--flush` |
| Logo asset | `src/shell/header/assets/neetechs-logo.png` | exported as `@neetechs/ui/assets/neetechs-logo.png` | |

### 1.5 Components, patterns, AI and domain modules

Full per-module classification is in [COMPONENT_MATRIX.md](./COMPONENT_MATRIX.md).

- **Components (37):** alert, avatar, badge, breadcrumb, button, button-group, card,
  checkbox, chip, choice-card, data-grid, description-list, dialog, disclosure,
  dock, drawer, dropdown, fab, icon-button, input, menu, pagination, panel, popover,
  progress, radio, segmented-control, select, skeleton, split-button, stat, switch,
  table, tabs, textarea, toast, tooltip.
- **Patterns (19):** command-palette, company-switcher, content-state,
  document-preview, editor-workspace, empty-state, error-state, form-layout,
  loading-state, master-detail, notification-center, page, profile-header,
  profile-menu, record-list, resource-card, search-bar, settings-layout, workflow.
- **AI (7):** ai-action-button, ai-approval-card, ai-conversation-panel,
  ai-prompt-input, ai-proposal-card, ai-suggestion-card, ai-tool-call.
- **Domain (9):** calendar (agenda-list, day-slice, day-timeline, event-card,
  month-grid, week-grid), billing, companies.

### 1.6 Behaviors (`src/behaviors/`)

`ids`, `direction`, `keyboard` (roving focus), `focus-trap`, `overlay`, `dialog`,
`drawer`, `dropdown`, `tabs`, `announcer`, `forms`, `data-grid`, `calendar`,
`state`, `viewport`, `navigation` (navbar, account menu, mobile nav), `sidebar`,
`popover`, `selection-indicator`. All accept DOM elements and return a
disposable controller. None import a framework.

### 1.7 Public package surface (`package.json`)

- 38 `exports` keys: JS entry points `.`, `./appearance`, `./behaviors`,
  `./behaviors/*`, `./localization`, `./types`; CSS bundles `./styles.css`,
  `./base.css`, `./tokens.css`, `./shell.css`, `./components.css`,
  `./patterns.css`, `./ai.css`, `./domain.css`; per-module globs
  `./components/*.css`, `./patterns/*.css`, `./shell/*.css`, `./ai/*.css`,
  `./domain/calendar/*.css`; 3 compatibility aliases
  (`./components/modal.css`, `./shell/right-drawer.css`,
  `./patterns/workspace-switcher.css`); one asset.
- CSS exports resolve to `src/**` (unflattened `@import` chains). The build
  (`scripts/copy-assets.mjs`) also copies every CSS and MD file into `dist/`.
- `files`: `dist`, `src`, `docs`, `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`.
- `api/public-api.json` is the frozen API baseline checked by `scripts/check-api.mjs`.

### 1.8 Quality gates and tests

| Gate | Script |
|---|---|
| tokens | `scripts/check-design-tokens.mjs` |
| accessibility (source) | `scripts/check-accessibility.mjs` |
| RTL (source) | `scripts/check-rtl.mjs` |
| architecture | `scripts/check-component-architecture.mjs` |
| state contracts | `scripts/check-state-contracts.mjs` |
| responsive (source) | `scripts/check-responsive.mjs` |
| content | `scripts/check-content-contracts.mjs` |
| docs samples | `scripts/check-docs.mjs` |
| public API | `scripts/check-api.mjs` |
| header types | `tsc --noEmit` on `tests/types/*.ts` |
| package | `scripts/check-package.mjs` (size budget, contents) |
| unit | 25 `node --test` files (176 tests) |
| browser | 16 Playwright specs (axe, RTL, responsive, header, visual snapshots) on `tests/pages/*.html` and `tests/accessibility/gallery.html` |

Results of running them are in [FINDINGS.md §1](./FINDINGS.md#1-verification-results).

### 1.9 Framework reference adapters (documentation only, not packaged)

- Angular: `docs/integrations/angular/nt-header.component.ts` (+ `.spec.ts`), a
  standalone `nt-global-header` that renders `ntRenderHeader` for SSR and mounts
  `ntMountHeader` after render.
- React: `docs/integrations/react/nt-header.tsx` (+ SSR and client tests).
- HTML: `docs/integrations/html/README.md`.

### 1.10 Repository hygiene items

- `src.zip` (1.5 MB, 841 files, stale copy of `src`) is tracked. Excluded from the package.
- `todo.txt` (remaining prompt list) and `CLAUDE.local.md` (agent rules) are tracked.
- `.github/workflows/publish-npm.yml` exists (manual publish gate). Not used in this audit.

## 2. `Neetechs_SDK`

npm workspace: `packages/sdk`, `packages/cli`, `packages/angular`. Angular pinned to
20.3.36 and TypeScript 5.9.3 at the root.

### 2.1 Angular adapter `@neetechs/angular` (`packages/angular`)

| File | Responsibility |
|---|---|
| `src/index.ts` | exports `provideNeetechs`, `NEETECHS_CONFIG`, `NEETECHS_CLIENT`, `NeetechsService`, `AuthSessionService`, `EntitlementService`, `authenticatedGuard`, `entitlementGuard`, `AngularSdkConfig` |
| `src/lib/providers/provide-neetechs.ts` | environment providers; browser client only on the browser platform |
| `src/lib/services/*.ts` | SDK client facade, auth session, entitlement (always denies), analytics router (not exported) |
| `src/lib/guards/*.ts` | `authenticatedGuard`, `entitlementGuard` |
| `src/lib/interceptors/neetechs-auth.interceptor.ts` | reserved, not exported |
| `package.json` | private, `0.0.0`, built with plain `tsc` (no Angular compiler), peers `@angular/core|common|router ^20.3.0`, `rxjs ^7.4.0` |

**The adapter contains no UI**: no component, directive, template, style or
dependency on `@neetechs/ui`. Classes are provided by factory and carry no
decorators, which is why plain `tsc` can build it.

### 2.2 Angular starter template (`templates/angular`)

- Depends on `@neetechs/ui` 0.4.1 and imports `@neetechs/ui/styles.css` in `src/styles.scss`.
- `src/app/app.component.ts` mounts the header imperatively with
  `ntMountHeader` + `ntCreateHeaderBrand` inside `afterNextRender`, and switches
  `dir`/`lang` for Arabic itself.
- `src/styles.scss` overrides the design-system font (`body { font-family: system-ui }`)
  and `app.component.scss` uses raw `rem` values.

### 2.3 SDK documentation website (`docs/website`)

162 tracked files (Angular layout, header, sidebar, footer, mobile navigation,
theme service, `_tokens.scss`, `_themes.scss`, shared components). **All 162 are
0-byte placeholders** created by `5e664b8 Scaffold SDK and documentation structure`.

### 2.4 SDK quality gates

`check:structure`, `check:boundaries` (browser import graph, includes
`packages/angular/src/index.ts`), `check:exports`, `typecheck`, `test`
(`node --test`, 162 tests). Results in [FINDINGS.md §1](./FINDINGS.md#1-verification-results).

## 3. Consumers of `@neetechs/ui` on this machine

Read-only survey of sibling repositories (`src/` only).

| App | `@neetechs/ui` | Framework | Uses `ntMountHeader` | Local header / sidebar / footer components | Uses `.nt-app-shell` / `.nt-sidebar` / `.nt-footer` | Hex literals in app styles |
|---|---|---|---|---|---|---|
| Neetechs_AI | 0.4.1 | React 18 | no | 0 / 0 / 0 | no / no / no | 35 |
| Neetechs_Analytics | 0.4.1 | Angular ^20.3 | yes | 2 / 1 / 1 | no / no / no | 0 |
| Neetechs_Apply | 0.4.1 | Angular ^20.1 + SSR | no | 4 / 1 / 1 | yes / yes / no | 11 |
| Neetechs_Billing | 0.4.1 | Angular ^20.1 + SSR | no | 4 / 0 / 1 | yes / yes / no | 85 |
| Neetechs_Cloud/frontend | 0.4.1 | Angular ^20.3 | no | 2 / 1 / 1 | no / no / no | 0 |
| Neetechs_Connect | 0.4.1 | Angular ^20.3 | yes | 2 / 1 / 1 | no / no / no | 0 |
| Neetechs_Developer | 0.4.1 | Angular ^20.3 + SSR | yes | 2 / 1 / 1 | no / no / no | 0 |
| Neetechs_Frontend | 0.4.1 | Angular ^20.1 + SSR | no | 3 / 0 / 1 | no / no / no | 123 |
| Neetechs_Myaccount | 0.4.1 | Angular ^20.1 + SSR | no | 5 / 0 / 1 | no / no / no | 92 |
| Neetechs_Pay | 0.4.1 | Angular ^20.3 | yes | 2 / 1 / 1 | no / no / no | 0 |
| Neetechs_devices | **0.2.0** | Angular ^20.1 + SSR | no | 1 / 0 / 1 | no / no / no | 4 |
| Neetechs_SDK/templates/angular | 0.4.1 | Angular 20.3.36 | yes | 0 / 0 / 0 | no / no / no | 0 |

"Local components" counts files matching `*header*.component.ts`, `*sidebar*.component.ts`
or `*footer*.component.ts` (page headers included). No app uses `@neetechs/angular`.
