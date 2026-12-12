# Phase 1 design audit: component matrix

Status definitions used here:

| Status | Meaning |
|---|---|
| **Verified** | Implemented, rendered on a browser test page (`tests/pages/*.html` or `tests/accessibility/gallery.html`), and every gate run on 2026-12-11 that covers it passed (axe, RTL, responsive, state and token checks). |
| **Implemented** | Source exists and passes the static gates, but no browser test page renders it. |
| **Requires improvement** | Works, but has a defect, a failing check, or a gap that blocks the framework goals. |
| **Incomplete** | Partial: the CSS or behavior exists but a needed part (renderer, config, nesting, states) is missing. |
| **Duplicated** | The same concern is implemented in more than one place. |
| **Missing** | Needed for the framework and not present. |

Columns: **FV** has `:focus-visible` · **RM** has its own `prefers-reduced-motion`
block · **Sizes** from modifiers · **JS** behavior helper · **CQ** uses
container queries. Line counts are from `src/` at `5981154`. Action is one of
reuse, improve, consolidate, remove or create; the phase number refers to
[IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md).

## Phase 15 status update (2026-12-11)

The tables below are the Phase 1 snapshot taken at `5981154`. This section
records where they stand after Phases 2–15. "Verified" uses the definition
above (rendered on a browser test page, gates passed). Verdicts come from the
page and spec named in the evidence column; none was reviewed by a person
other than the implementer (see the last paragraph).

| Item | Now | Evidence |
|---|---|---|
| combobox, slider, dropzone, date-picker, stepper, accordion, split-button, field | Verified | `forms.html`, `forms.spec.mjs` (axe in 5 combos, snapshots) |
| tree, breadcrumb, data-grid adaptive | Verified | `data.html`, `data.spec.mjs` |
| tooltip, submenu, command-palette (with behavior helper), menu | Verified | `overlays.html`, `overlays.spec.mjs` |
| page templates | Verified | `templates.html`, `templates.spec.mjs` |
| resource-card, ai-approval-card, ai-proposal-card, day-slice | Verified, `:focus-visible` added (F-20) | `resilience.html`, `resilience.spec.mjs` |
| drill-down navigation, keyboard-inset handling | Verified (keyboard inset only with a simulated inset, not a device) | `resilience.spec.mjs`, `viewport-insets.test.mjs` |
| ai-action-button, ai-prompt-input, ai-suggestion-card, ai-tool-call, calendar event-card and day-timeline, companies | Verified (rendered, axe, 320 px, snapshots) | `domain-ai.html`, `domain-ai.spec.mjs` |
| header, sidebar, footer, composed shell | Verified, with visual baselines (F-19) | `*-configurable.html`, `app-shell-composed.spec.mjs`, `shell-baselines.spec.mjs` |
| every test page in LTR and RTL | axe: zero violations | `all-pages-a11y.spec.mjs` |
| Angular shell entries and `provideNeetechsShell` | Verified in the SDK (unit/SSR tests, scratch app builds on Angular 20.1 and 20.3) | SDK `angular-*.test.mjs` |
| `@neetechs/angular/ui` as one entry | Missing by design: split into `header`, `sidebar`, `footer`, `navigation`, `appearance`, `shell` entries | SDK `packages/angular/package.json` |
| ng-packagr build | Missing: the package keeps its `ngc` partial build | SDK Phase 14 notes |
| Primitive tokens, high-contrast selector, accent, motion duplicates, theme type duplicates, compatibility aliases, icon registry (F-01, F-07, F-08, F-13) | Not changed after Phase 1 in this series; status in the tables below still stands | see `FINDINGS.md` |
| Consumer apps' local chrome | Unchanged; see [adoption-guide.md](../adoption-guide.md) | |

**Independent review is not done.** The roadmap asks for a review by a
different model or agent than the implementer; every verdict here is the
implementer's own and should be treated as unreviewed.

## 1. Foundations

| Item | Path | Status | Notes | Action (phase) |
|---|---|---|---|---|
| Primitive tokens | `src/styles/tokens/*.css` | Requires improvement | 307 tokens; dark-orange accent bypasses them with literals (F-01) | improve (2) |
| Semantic roles: dark/light | `src/styles/themes/dark.css`, `light.css` | Verified | 168 roles each, parity test passes | reuse (2–3) |
| High contrast | `src/styles/themes/high-contrast.css` | Requires improvement | works; legacy `[data-nt-theme='high-contrast']` selector vs `data-nt-contrast` axis (F-07) | improve (3) |
| Compatibility aliases | `src/styles/tokens/compatibility.css` | Implemented | 26 deprecated aliases; needs a removal version | reuse (2) |
| Accent | `src/styles/appearance/accent.css` | Requires improvement | 5 accents × 2 themes; failing unit test (F-01); no custom brand accent (D8) | improve (2–3) |
| Density | `src/styles/appearance/density.css` | Verified | | reuse |
| Motion | `src/styles/appearance/motion.css`, `animations/motion.css` | Duplicated | `animate-*` utilities are defined in both files (reduced-motion overrides in the appearance file) | consolidate (2) |
| Appearance controller | `src/appearance/*.ts` | Verified | system/light/dark, cookie, cache, pre-paint bootstrap; naming inconsistent (F-08) | improve naming (3) |
| Theme/accent/density types | `src/types/index.ts`, `src/appearance/types.ts` | Duplicated | `NtAccentName`/`NtAccentPreference`, `NtDensityName`/`NtDensityPreference`, `NtThemeName` with `high-contrast` (F-07) | consolidate (3) |
| Text utilities | `src/styles/utilities/text.css`, `src/styles/localization.css` | Implemented | localization.css restyles `.nt-text-*` for scripts; intentional layer | reuse |
| Layout utilities | `src/styles/utilities/layout.css` | Implemented | | reuse |
| Localization formatters | `src/localization/index.ts` | Implemented | `Intl` wrappers; no message/label catalog (by design: apps own strings) | reuse (13) |
| Direction helpers | `src/behaviors/direction.ts`, `src/styles/localization.css` | Verified | `check:rtl` + `localization.spec.mjs` pass | reuse (13) |
| Icon system | `src/shell/header/unified-header.icons.ts` | Incomplete | 12 header-only icons; no shared registry (F-13) | create `src/icons/` (4) |

## 2. Shell and navigation

| Item | Path | Lines | FV | RM | JS | CQ | Status | Notes | Action (phase) |
|---|---|---|---|---|---|---|---|---|---|
| Unified header renderer | `src/shell/header/unified-header.ts` | 95 | | | yes | | Requires improvement | single function with 9 responsibilities (F-09); 1-level groups; no modes or injection slots (F-05) | improve, split (5) |
| Header controller | `unified-header.controller.ts` | 237 | | | yes | | Requires improvement | `update()` replaces the whole subtree (F-05); hard-coded breakpoint (F-12); runtime tokens fail `check:tokens` (F-01) | improve (5) |
| Header CSS | `src/shell/header/header.css` | 636 | Y | Y | | | Requires improvement | 5 failing browser tests (F-01); styles navbar/mobile-nav/dropdown internals (F-06) | improve (5) |
| Header brand/ecosystem/account/preferences | `unified-header.brand.ts`, `.ecosystem.ts`, `.account.ts`, `.preferences.ts` | 30–88 | | | yes | | Implemented | unit-tested; brand logo default is remote (F-11); ecosystem list is fixed, no overrides | improve (4–5) |
| Navbar | `src/shell/navbar/navbar.css`, `ntCreateNavbar` | 283 | Y | Y | yes | | Verified | used by the header; one panel level | reuse (5) |
| Mobile nav drawer | `src/shell/mobile-nav/mobile-nav.css`, `ntCreateMobileNav` | 255 | Y | Y | yes | | Incomplete | flat sections only; no drill-down for nested menus | improve (5, 13) |
| Sidebar | `src/shell/sidebar/sidebar.css`, `ntCreateSidebar` | 924 | Y | Y | yes | | Incomplete | strong behavior (rail, off-canvas, groups, persistence); no config/renderer; one group level; geometry split with app-shell (F-06) | create renderer, consolidate (6) |
| Footer | `src/shell/footer/footer.css` | 257 | Y | Y | | Y | Incomplete | CSS only; no config/renderer; used by 0 apps | create renderer (7) |
| App shell | `src/shell/app-shell/app-shell.css` | 438 | - | Y | via sidebar | | Duplicated | 29 rules style `.nt-sidebar*` (F-06); no composition API | consolidate, create renderer (8) |
| Content frame | `src/shell/content-frame/content-frame.css` | 94 | - | - | | | Verified | | reuse (8, 12) |
| Skip link | `.nt-skip-link` in `src/styles/accessibility.css` | | Y | | | | Implemented | not emitted by any renderer | reuse in shell renderer (8) |
| Navigation engine (tree, overrides, current) | | | | | | | Missing | D4/D5 | create (4) |
| Region modes (append/prepend/replace/disabled) | | | | | | | Missing | D5 | create (4–8) |
| Slot system | | | | | | | Missing | D6 | create (4–8) |
| Brand config (logos per theme, colors) | | | | | | | Missing | D8 | create (3–5) |
| Angular shell components | `Neetechs_SDK/packages/angular` | | | | | | Missing | F-03; only an unpackaged reference header in `docs/integrations/angular/` | create (14) |
| Consumer local headers/sidebars/footers | 11 apps (INVENTORY §3) | | | | | | Duplicated | F-04 | remove after migration (out of scope; per-app later) |
| SDK docs website chrome/tokens | `Neetechs_SDK/docs/website/**` | 0 | | | | | Duplicated | 162 empty placeholder files that form a second system (F-14) | remove/replace (owner decision) |

## 3. Components (`src/components/`)

| Component | Lines | FV | RM | Sizes | JS | CQ | Status | Notes | Action (phase) |
|---|---|---|---|---|---|---|---|---|---|
| button | 279 | Y | Y | sm/md/lg | | | Verified | quality bar per `CLAUDE.local.md` | reuse (9) |
| icon-button | 163 | Y | Y | sm/md/lg | | | Verified | | reuse (9) |
| button-group | 112 | Y | Y | sm/lg | | | Verified | | reuse (9) |
| split-button | 293 | Y | Y | sm/lg | via dropdown | | Implemented | no test page | verify (9) |
| fab | 282 | Y | Y | sm/lg | | | Verified | | reuse |
| input (+ `.nt-field`) | 164 | Y | Y | sm/md/lg | forms | | Verified | field wrapper lives in `input.css` | improve: own `field` module (9) |
| textarea | 87 | Y | Y | sm/md/lg | forms | | Verified | | reuse (9) |
| select | 118 | Y | Y | sm/md/lg | | | Verified | native select only | reuse (9) |
| checkbox | 190 | Y | Y | sm/md/lg | | | Verified | | reuse (9) |
| radio | 167 | Y | Y | sm/md/lg | | | Verified | | reuse (9) |
| switch | 196 | Y | Y | sm/md/lg | | | Verified | | reuse (9) |
| segmented-control | 265 | Y | Y | sm/md/lg | selection-indicator | | Verified | | reuse (9) |
| choice-card | 245 | Y | Y | sm/lg | | | Verified | | reuse (9) |
| chip | 270 | Y | Y | sm/md/lg | | | Verified | | reuse (9) |
| badge | 181 | - | Y | sm/md/lg | | | Verified | non-interactive | reuse |
| avatar | 299 | Y | Y | xs–xl | | | Verified | | reuse |
| card | 337 | Y | Y | | | | Verified | | reuse (10) |
| panel | 317 | Y | Y | | | | Verified | | reuse (10) |
| stat | 434 | Y | Y | sm/lg | | | Verified | | reuse (10) |
| description-list | 188 | - | - | | | | Verified | | reuse (10) |
| table | 221 | Y | - | | | Y | Verified | no own reduced-motion block (global fallback) | improve (10) |
| data-grid | 521 | Y | Y | | yes | Y | Verified | | reuse (10) |
| pagination | 251 | Y | Y | sm/lg | | | Verified | | reuse (10) |
| breadcrumb | 208 | Y | Y | | | | Verified | not wired to the navigation engine | improve (4, 12) |
| tabs | 394 | Y | Y | sm/lg | yes | | Verified | | reuse |
| disclosure | 155 | Y | Y | sm | | | Verified | serves as accordion item; no accordion group behavior | improve (9) |
| progress | 269 | - | Y | sm–xl | | | Verified | | reuse |
| skeleton | 268 | - | Y | sm–xl | | | Verified | | reuse |
| alert | 227 | Y | Y | | | | Verified | | reuse (11) |
| toast | 346 | Y | Y | | announcer | | Verified | | reuse (11) |
| dialog (+ `modal` alias) | 349 | Y | Y | sm–xl | yes | | Verified | 55 legacy `.nt-modal` rules (F-24) | reuse (11) |
| drawer (+ `right-drawer` alias) | 494 | Y | Y | sm–xl | yes | | Verified | imported twice by bundles (F-23) | reuse (11) |
| dropdown | 326 | Y | Y | sm/lg | yes | | Verified | | reuse (11) |
| menu | 316 | Y | Y | | via dropdown | | Implemented | not on a test page; no nested submenu behavior | improve (11) |
| popover | 176 | Y | Y | sm/lg | yes | | Verified | | reuse (11) |
| tooltip | 268 | - | Y | sm/lg | popover | | Implemented | not on a test page | verify (11) |
| dock | 320 | Y | Y | sm/lg | | | Verified | | reuse |
| combobox / autocomplete | | | | | | | | Missing | | create (9) |
| slider / range | | | | | | | | Missing | | create (9) |
| file upload / dropzone | | | | | | | | Missing | | create (9) |
| date picker | | | | | | | | Missing | calendar behaviors exist in `domain/` and `behaviors/calendar.ts` | create (9) |
| tree view | | | | | | | | Missing | needed for nested sidebar alternative and data | create (10) |
| stepper (standalone) | | | | | | | | Missing | `.nt-step-indicator` exists inside `patterns/workflow` | consolidate (9) |

## 4. Patterns (`src/patterns/`)

| Pattern | Lines | FV | RM | CQ | Status | Notes | Action (phase) |
|---|---|---|---|---|---|---|---|
| page (page header, toolbar) | 304 | - | - | Y | Verified | basis for page templates | reuse (12) |
| form-layout | 107 | - | - | Y | Verified | | reuse (9, 12) |
| settings-layout | 284 | Y | Y | Y | Verified | | reuse (12) |
| master-detail | 104 | - | - | Y | Verified | | reuse (12) |
| record-list | 303 | Y | Y | Y | Verified | | reuse (10) |
| resource-card | 259 | - | Y | Y | Requires improvement | contains actions but no `:focus-visible` (F-20) | improve (13) |
| profile-header | 206 | - | - | Y | Verified | | reuse |
| profile-menu | 299 | Y | Y | | Duplicated | header re-styles it (F-06) | consolidate (5) |
| company-switcher (+ `workspace-switcher` alias) | 391 | Y | Y | | Implemented | 68 alias rules; not on a test page | verify (5) |
| search-bar | 458 | Y | Y | | Verified | sidebar re-styles it (F-06) | consolidate (6) |
| command-palette | 489 | Y | Y | | Implemented | no behavior helper, no test page | improve (11) |
| notification-center | 444 | Y | Y | | Implemented | no test page | verify (11) |
| content-state / empty / error / loading | 237–288 | mixed | mixed | | Verified | content-state, error-state, loading-state on test pages; empty-state is not | reuse (12) |
| document-preview | 170 | Y | - | | Verified | | reuse |
| editor-workspace | 277 | Y | Y | Y | Verified | | reuse |
| workflow (step indicator) | 169 | - | - | Y | Verified | | consolidate stepper (9) |

## 5. AI and domain

| Module | Status | Notes | Action |
|---|---|---|---|
| ai-conversation-panel, ai-approval-card | Verified / Requires improvement | approval card has actions but no `:focus-visible` (F-20) | improve (13) |
| ai-action-button, ai-prompt-input, ai-suggestion-card, ai-tool-call | Implemented | no test page | verify (15) |
| ai-proposal-card | Requires improvement | no `:focus-visible`, no reduced-motion block | improve (13) |
| calendar (6 modules) | Implemented | `day-slice` has no `:focus-visible`/reduced-motion; not on test pages except agenda (snapshot) | verify (15); keep in `domain/` (F-10) |
| billing, companies | Implemented | domain-only; keep out of core | reuse |

## 6. Angular adapter (`Neetechs_SDK/packages/angular`)

| Item | Status | Notes |
|---|---|---|
| `provideNeetechs`, `NeetechsService`, `AuthSessionService`, guards | Verified (SDK scope) | typecheck, boundaries and 162 tests pass; out of UI scope |
| UI entry point `@neetechs/angular/ui` | Missing | F-03 |
| ng-packagr build | Missing | F-15 |
| Peer range for Angular 20.1 consumers | Requires improvement | F-15 |
| Starter template UI | Requires improvement | imperative header mount, font override (F-18) |
