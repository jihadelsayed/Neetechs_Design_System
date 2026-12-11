# Phase 1 design audit: implementation roadmap

Fifteen phases. Each one is a self-contained, reviewable change set that keeps
`main` green and keeps the public API additive (`check:api`). "DS" means
`Neetechs_Design_System`; "SDK" means `Neetechs_SDK`. Finding IDs (F-xx) refer
to [FINDINGS.md](./FINDINGS.md); decisions (D-x) refer to
[ARCHITECTURE.md](./ARCHITECTURE.md).

**Gate for every phase (DS):** `npm test` and `npx playwright test` pass;
`check:package` stays under budget; new public symbols are added to
`api/public-api.json`; docs samples pass `check:docs`. **Gate for SDK phases:**
`npm run typecheck`, `npm test`, `check:boundaries`, `check:exports`.

Out of scope for every phase: Django, databases, authentication business logic,
payments, WebSockets, app business features, publishing to npm, deploying, and
GitHub Actions.

---

## Phase 1: Design audit (this iteration, done)

- **Deliverables:** `docs/design-audit/{INVENTORY,FINDINGS,ARCHITECTURE,COMPONENT_MATRIX,IMPLEMENTATION_ROADMAP}.md`.
- **Acceptance:** every relevant component classified; findings cite files; all existing checks run and reported. ✔

## Phase 2: Design tokens

- **Goal:** restore a green `main` and make tokens the single source of visual truth.
- **Work:**
  1. F-01: declare `--nt-header-panel-shift: 0px` and `--nt-header-panel-max-height: 100dvh`
     on `.nt-header[data-nt-header]`, or add a documented runtime-token allowlist
     to `scripts/check-design-tokens.mjs`.
  2. F-01: move dark-orange accent literals (`src/styles/appearance/accent.css:23-41`)
     into primitives in `src/styles/tokens/color.css` (amber scale), then reference them.
  3. Decide on the 5 header browser failures (opaque header, hidden control
     labels at 1440px with contextual actions). Fix the CSS or update the specs, and record the decision.
  4. Consolidate `animate-*` definitions (`styles/animations/motion.css` vs `styles/appearance/motion.css`).
  5. Add a removal version to each alias in `tokens/compatibility.css` and `docs/migration.md`.
  6. Add brand-input tokens (`--nt-brand-accent`, `--nt-brand-accent-contrast`) to all three themes as inputs only (D8).
- **Files:** `src/styles/tokens/*`, `src/styles/appearance/accent.css`, `src/shell/header/header.css`, `scripts/check-design-tokens.mjs`, `tests/browser/unified-header-*.spec.mjs`.
- **Depends on:** none.
- **Acceptance:** `npm test` passes end to end; 228/228 browser tests pass; zero hex literals outside `tokens/` and the documented high-contrast exceptions.

## Phase 3: Theme system

- **Goal:** one theme model: theme × contrast × accent × density × motion, plus brand.
- **Work:** unify `NtThemeName`/`NtAccentName`/`NtDensityName` with `appearance/types.ts`
  (deprecated aliases kept) (F-07); keep `[data-nt-theme='high-contrast']` as an alias,
  documented; add `nt`-prefixed appearance aliases (F-08); implement the `[data-nt-brand]`
  derivation layer with `color-mix()` for light/dark/high-contrast and a dev-time
  contrast check helper `ntCheckBrandContrast()`; per-theme logos in `NtBrandConfig` (F-11).
- **Files:** `src/appearance/*`, `src/types/index.ts`, `src/styles/themes/*`, new `src/styles/appearance/brand.css`, new `src/config/brand.ts`.
- **Depends on:** 2.
- **Acceptance:** light, dark, system, high contrast and forced colors render correctly on `tests/pages/*` (axe passes in each); a custom brand accent passes WCAG AA for text-on-accent in light and dark; `check:api` shows only additions.

## Phase 4: Navigation engine

- **Goal:** one framework-free navigation model for every region (D4, D5).
- **Work:** `src/navigation/{types,resolve,current,validate}.ts` per ARCHITECTURE §4;
  converters to and from `NtHeaderNavItem`; shared icon registry `src/icons/` (F-13);
  `ntCreateEcosystemNavigation` returns an `NtNavItem` base that overrides can target.
- **Depends on:** 2.
- **Acceptance:** unit tests cover append, prepend, insertBefore/After, replace, update, disable,
  hide and remove at depths 1–3; missing-ID overrides are reported and do not throw;
  duplicate IDs and unsafe URLs are rejected; output is deterministic (same input
  gives byte-identical output); no DOM access (runs in Node).

## Phase 5: Configurable header

- **Goal:** the header consumes the navigation engine, modes and slots without breaking `NtHeaderConfig`.
- **Work:** split `ntRenderHeader` into section renderers (F-09) with byte-identical
  output for existing configs; nested group flyouts (2 levels desktop, drill-down
  mobile); region and list modes; slot hosts `header.start|center|end|mobile-drawer.end`;
  make `update()` preserve slot hosts (keyed region replacement instead of
  `root.replaceChildren`) (F-05); use `ntViewportQuery` (F-12); move navbar,
  dropdown and profile-menu header overrides into a labelled composition section (F-06).
- **Files:** `src/shell/header/**`, `src/shell/navbar/navbar.css`, `src/shell/mobile-nav/mobile-nav.css`, `src/behaviors/navigation.ts`.
- **Depends on:** 3, 4.
- **Acceptance:** all existing header unit, SSR and browser tests pass unchanged; new tests show that
  injected slot content survives 10 consecutive `update()` calls; keyboard: arrow/Escape/Tab
  behavior in nested flyouts matches the disclosure navigation pattern; axe passes in LTR and RTL at 320/768/1440 px.

## Phase 6: Configurable sidebar

- **Goal:** `ntRenderSidebar(config)` + `ntMountSidebar()` on top of the existing `ntCreateSidebar`.
- **Work:** `src/shell/sidebar/sidebar.{types,render,controller}.ts`; sections →
  groups → nested groups (3 levels); badges, icons, disabled and hidden items;
  slots `sidebar.header|before-nav|after-nav|footer`; consolidate sidebar
  geometry out of `app-shell.css` into `sidebar.css` (F-06); fold the
  `.nt-search-bar` overrides into a composition section.
- **Depends on:** 4.
- **Acceptance:** rail, off-canvas, persistence and group behavior tests still pass; current-route
  ancestors auto-expand; collapsed rail exposes accessible names; no visual diff on the existing
  `patterns-shell-desktop/mobile` and `rtl-shell` snapshots.

## Phase 7: Configurable footer

- **Goal:** `ntRenderFooter(config)` for the existing `.nt-footer` contract.
- **Work:** `src/shell/footer/footer.{types,render}.ts`; columns from `NtNavItem`;
  legal, social, copyright, brand; `compact`/`raised` variants; slots
  `footer.start|end|bottom`; modes.
- **Depends on:** 4.
- **Acceptance:** SSR string output is deterministic; container-query layout verified at
  320/768/1440 px LTR/RTL; axe clean; links are escaped and URL-validated like the header.

## Phase 8: Application shell

- **Goal:** `ntRenderAppShell(NtShellConfig)` + `ntMountAppShell()` that compose regions (D3, D9).
- **Work:** `src/shell/app-shell/app-shell.{render,controller}.ts`; landmarks
  (`banner`, `navigation`, `main`, `contentinfo`), skip link, `shell.banner|content|aside`
  slots; `disabled` regions collapse the grid; region controllers stay independent and
  can still be used alone.
- **Depends on:** 5, 6, 7.
- **Acceptance:** each region mounts standalone and inside the shell with identical markup;
  `disabled` sidebar removes the column; one `destroy()` releases all listeners
  (verified by test); visual snapshots added for the shell in light, dark and high
  contrast, LTR and RTL.

## Phase 9: Form components

- **Goal:** complete form set on the `button.css` quality bar.
- **Work:** extract `.nt-field` into its own module (keeping the old path); add
  combobox/autocomplete (ARIA 1.2 combobox), slider, file upload/dropzone, date
  picker (reusing `behaviors/calendar.ts`), standalone stepper (consolidate
  `.nt-step-indicator`), accordion group behavior for `disclosure`; verify
  `split-button`.
- **Depends on:** 2, 3.
- **Acceptance:** every new component has all 3 themes, sizes, disabled/invalid/loading states,
  `:focus-visible`, reduced motion, RTL and a gallery entry; axe and keyboard tests pass.

## Phase 10: Data components

- **Goal:** consistent data display.
- **Work:** tree view (shares the navigation tree model); table reduced-motion block; breadcrumb
  generated from `ntMarkCurrent` ancestors; empty, loading and error states wired into table,
  data-grid and record-list.
- **Depends on:** 4, 9.
- **Acceptance:** mobile record mode for data-grid at 320 px; sortable/selectable states announced; RTL snapshots.

## Phase 11: Overlay components

- **Goal:** one overlay stack.
- **Work:** nested submenu behavior for `menu`; command-palette behavior helper;
  notification-center and tooltip test pages; confirm all overlays use `ntCreateOverlay`
  and the `--nt-z-*` layering in `docs/layering.md`.
- **Depends on:** 2.
- **Acceptance:** stacked overlays (drawer → dialog → popover) restore focus correctly; Escape
  closes only the top layer; scroll lock is reference-counted; tests cover each.

## Phase 12: Page templates

- **Goal:** standard page compositions on top of the shell.
- **Work:** list, detail, create/edit, settings, dashboard, search results, empty
  first-run (from `patterns/page`, `form-layout`, `settings-layout`, `master-detail`,
  `content-frame`); markup recipes plus SSR renderers only where structure is fixed.
- **Depends on:** 8, 9, 10.
- **Acceptance:** each template appears in the gallery and passes axe, RTL and 320/768/1440 px checks.

## Phase 13: Responsive UX, accessibility and RTL

- **Goal:** close the cross-cutting gaps.
- **Work:** mobile drill-down navigation; safe-area and on-screen keyboard handling in
  drawers and sheets; 200% zoom checks; `:focus-visible` for `resource-card`,
  `ai-approval-card`, `ai-proposal-card`, `day-slice` (F-20); Arabic fixtures for every region
  (long labels, mixed bidi content, mirrored chevrons).
- **Depends on:** 5–12.
- **Acceptance:** axe has zero violations on all test pages in LTR and RTL; keyboard-only walkthrough of the
  shell recorded as a Playwright test; 200% zoom has no clipped controls at 1280 px.

## Phase 14: Angular integration and npm packaging

- **Goal:** `@neetechs/angular/ui` (D2) and a lean `@neetechs/ui` package (F-02).
- **Work (SDK):** ng-packagr build for `packages/angular` with a `ui` secondary entry;
  peer range `^20.1.0` (F-15); `provideNeetechsShell`, `nt-app-shell`, `nt-header`,
  `nt-sidebar`, `nt-footer`, `*ntSlot`, router and appearance bridges; thin behavior
  directives; promote `docs/integrations/angular/nt-header.component.ts`; update
  `templates/angular` to use `<nt-app-shell>` and drop its font override (F-18);
  extend `check:boundaries` so the root entry never imports `ui`.
- **Work (DS):** ship CSS from one location; optional flattened `dist/neetechs-ui.css`;
  exclude reference sources and audit docs from `files`.
- **Depends on:** 8 (shell API frozen), 2.
- **Acceptance:** `npm pack --dry-run` is under budget; a local tarball installs into the
  starter template and into one Angular 20.1 app (on a branch, not committed to
  the app) and passes `ng build` with SSR; hydration has no mismatch warnings;
  `@neetechs/angular` root import works without `@neetechs/ui` installed. No publishing.

## Phase 15: Design verification and documentation

- **Goal:** prove it works and make it adoptable.
- **Work:** gallery covering every Verified component and all shell modes; visual
  baselines for header, sidebar, footer and forms (F-19); migration guide per app
  (replace local header/sidebar/footer with shell config) (F-04); docs for
  config, overrides, slots, branding and Angular; remove `src.zip`, retire
  `todo.txt` and update `CLAUDE.local.md` (F-21, F-22), all with owner sign-off;
  plan for retiring the SDK `docs/website` placeholders (F-14).
- **Depends on:** 1–14.
- **Acceptance:** every row in [COMPONENT_MATRIX.md](./COMPONENT_MATRIX.md) is Verified or
  intentionally Missing with a reason; independent review (different model/agent from the
  implementer) finds no undocumented feature or fake capability.

---

## Dependency graph

```text
1 → 2 → 3 ─┐
     │     ├→ 5 ─┐
     └→ 4 ─┼→ 6 ─┼→ 8 → 12 ─┐
           └→ 7 ─┘          ├→ 13 → 15
     2,3 → 9 → 10 ──────────┤
       2 → 11 ──────────────┘
           8 → 14 ─────────────────→ 15
```

Phases 9 and 11 can run in parallel with 4–7 because they touch disjoint files.
