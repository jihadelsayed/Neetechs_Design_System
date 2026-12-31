# Changelog

All notable changes to `@neetechs/ui` are documented here. The project follows
[Semantic Versioning](https://semver.org/); while on `0.x`, minor versions may
add features and patch versions fix bugs. Breaking changes are always called
out explicitly and ship with compatibility aliases where feasible.

Releases are cut by `semantic-release` from Conventional Commits, but only
when the package owner manually runs the release workflow with `publish: true`.

## Unreleased

### Native QML (`Neetechs.UI` 0.1.8)

- `NTile`: with `opens` set, an arrow at the end of the tile leads to the details (`opened()`), separate from the switch and reachable with Tab.
- System colours: in the light scheme, KDE's lock screen and other areas that are always dark have light text. It was dark on dark.
- `NMenuItem`, `NMenuSeparator`: lines of a menu; one that does not apply is hidden with `visible` and takes no room.
- `NeetechsTokens.textScale`: larger text everywhere, 1 to 1.5; controls and icons grow by half as much.
- `NButton`: text that does not fit ends with "…" instead of being cut.
- `NIcon`: no longer jagged on an ordinary screen next to a sharp one.
- `NSwitch`: no wider than it looks, so it can stand at the end of a line.
- `NDialog`, `NMenu`: give the keyboard back to the control that had it.
- `NMenu`: `popupAt(item)` opens it from the keyboard with the first usable line chosen; a menu in its own window starts without a wrong line marked. Its lines start on the right in Arabic. Up from the first line goes to the last one, and Home and End work.
- `NNavBar`: `panelRadius` rounds the corners that lie at the edge of a rounded panel.
- `NSearchField`: searches with every letter of an on-screen keyboard, not only after a finished word.
- `NButton`, `NDockButton`, `NTile`: Enter presses the focused control; before, only Space did.

### Native QML (`Neetechs.UI` 0.1.7)

- Fixed: `NSlider` and `NProgressBar` drew the empty part as filled, and the other way round, in right-to-left layouts.

### Native QML (`Neetechs.UI` 0.1.6)

- Fixed: `NMenu` entries written as `MenuItem` children used the system palette and could be unreadable when the Neetechs theme differs from the system scheme.
- Fixed: `NDialog` content is mirrored in right-to-left languages.

### System appearance (`neetechs-ui-appearance` 0.1.5)

- New Debian package: KDE colour schemes, KDE defaults, GTK 3/4 themes, editor themes and Konsole schemes in dark, light and high contrast, all generated from the native tokens by `scripts/generate-system-appearance.py` with a readability check. See `docs/system-appearance.md`.

### Native QML (`Neetechs.UI` 0.1.4)

- `NTooltip`: themed tooltip that sits wholly above or below a chosen item, waits 500 ms, dismisses on press or leave and never shows two at once.

### Native QML (`Neetechs.UI` 0.1.3)

- `NProgressButton`: a button that shows real pending or determinate progress and refuses duplicate activation. `NProgressBar.barColor` is new.

### Native QML (`Neetechs.UI` 0.1.2)

- Fixed: `NDock` looked grey in the light scheme over dark content. `NDock.glassAlpha` and `NGlassSurface.alpha` are new.

### Native QML (`Neetechs.UI` 0.1.1)

- `NAutoHide` (always, intelligent and auto hide), `NDock` (sliding edge surface) and `NDockButton`. Additive: existing components and tokens are unchanged.

## 0.5.0 (not yet published)

### Appearance

- The default accent is purple and the dark theme uses neutral graphite surfaces. Saved theme and accent choices are kept; every accent stays available.
- Softer shadows, flat cards and slightly smaller corners. `--nt-elevation-card` stays valid inside a shadow list.
- The obsidian ramp and the native desktop palette are unchanged.

### Added

- Language selector: `ntCreateLanguageMenu`, `ntLocaleHref`, `ntRenderLanguageSelector`, `ntMountLanguageSelector`. Header choices accept `code`, `description`, `lang` and `href`.
- Header: entries that do not fit move into a "More" menu.
- Sidebar: `iconMode`, `density`, `railGroups`, `accordion`, `filter`, `footnote`, `resizable`; status dots; external link marks; submenus in the collapsed rail.
- Shell: `layout`, `contentWidth`, `scroll` and the `toolbar`, `secondary` and `status` slots.
- Footer variants `marketing`, `workspace` and `hidden`.
- 34 navigation icons, and a playground (`playground/index.html`) with every option in the URL.

### Changed

- The selected sidebar entry is an accent tint with an indicator bar instead of a bright fill; section labels use sentence case.
- Entries without an icon no longer show a letter tile in the full-width sidebar. `iconMode: 'all'` restores it.
- Groups in the collapsed rail open a submenu. `railGroups: 'inline'` restores the old list.
- Theme, language and notification controls in the header show icons only; their accessible names are unchanged.
- Shipped CSS files no longer carry comments; the source repository keeps them.
- While the sidebar shows the brand, the header leaves its own out.
- Buttons beside a primary button match its height.

### Fixed

- A closed native `<dialog>` with `nt-dialog`, `nt-modal` or `nt-drawer` stays hidden.
- A sidebar has one current entry even when its main and bottom menus both match the route; the more specific route wins.
- Dropdown arrows in the header and the check mark in the combobox pointed sideways in right-to-left pages.
- Invalid fields have a clearly visible border.
- The shell's menu button drew an oversized icon.

### Shared tokens and native libraries

- Added the `@neetechs/ui/tokens.json` export: the token source the native (QML, Python, C++) outputs are generated from.
  It describes the native brand palette; the web CSS themes are unchanged.
- Native libraries are versioned separately (`neetechs-ui` for Python, `Neetechs.UI` / `Neetechs::UI` for Qt).


### Packaging

- CSS now ships from one location: every CSS export points at `dist/`, and `src/` is no longer published. Direct `node_modules/@neetechs/ui/src/...` paths stop working; use the package exports or `dist/neetechs-ui.css`.
- Added `@neetechs/ui/neetechs-ui.css`: the whole system as one flat stylesheet (no `@import`), generated by `scripts/bundle-css.mjs`. Package budget raised to 560 KiB for it.
- The logo asset export now resolves (`dist/shell/header/assets/neetechs-logo.png` is copied on build).

### Verification and adoption

- Added fixtures and specs for the AI, calendar and company modules that had no
  browser page, and visual baselines for the header, sidebar and footer pages.
- Component matrix updated with a Phase 15 status section.
- Added [adoption-guide.md](docs/adoption-guide.md): migration steps, per-app
  notes and the retirement items that still need owner sign-off.

### Responsive, accessibility and RTL hardening

- Added `ntCreateDrillDown` (mobile drill-down navigation) and
  `ntTrackKeyboardInset`; bottom drawers and the mobile dialog sheet stay above
  the on-screen keyboard. See
  [responsive-a11y-rtl-hardening.md](docs/responsive-a11y-rtl-hardening.md).
- Light `--nt-text-muted` is now `#526077` (4.5:1 on tints). Calendar agenda
  "today" uses `--nt-accent-text`.
- `:focus-visible` for `resource-card`, `ai-approval-card`, `ai-proposal-card` and
  `day-slice`.
- Axe reports zero violations on every test page in LTR and RTL.

### Page templates

- Added `.nt-template` compositions: list, detail, create/edit, settings,
  dashboard, search results and first run. See
  [page-templates.md](docs/page-templates.md).
- `.nt-table` column headers meet 4.5:1 in the light theme; row headers use the
  primary text color.

### Overlays

- Added `ntCreateSubmenu` (nested menus), `ntCreateCommandPalette` and
  `ntCreateTooltip`. See [overlays.md](docs/overlays.md).
- Fixed stacked modals: a dialog opened from an open drawer was inert because
  the drawer isolated its backdrop. Nested modals now lift the lower lock on
  their own branch and restore it on close.
- Escape inside a submenu no longer closes the whole menu; menu type-ahead and
  roving focus ignore items of nested menus.
- Tooltips are hoverable and stay inside the viewport; unread notification
  text meets 4.5:1 in the light theme.

### Data components

- Added the tree view (`ntCreateTree`, `.nt-tree`) and breadcrumb behaviors
  (`ntCreateBreadcrumb`, `ntMarkCurrent`). See
  [data-components.md](docs/data-components.md).
- Data grid: `.nt-data-grid--adaptive` swaps the table for the record list
  below 30rem of the grid's own width; added `__error`; column headers now
  meet 4.5:1 contrast; tables and sort icons honor reduced motion.

### Form components

- Added the combobox (`ntCreateCombobox`), slider (`ntCreateSlider`), file
  upload (`ntCreateDropzone`), date picker (`ntCreateDatePicker`),
  standalone stepper and accordion (`ntCreateAccordion`). Each has sizes,
  disabled, invalid and loading states, focus rings, reduced motion and RTL.
  See [form-components.md](docs/form-components.md).
- `.nt-field` moved to `components/field.css`; `components/input.css` still
  includes it.
- `.nt-step-indicator` is now `.nt-stepper` under its original name, with
  identical styles.
- `ntCreateCalendarGrid` keeps rows aligned when dates are disabled and gained an
  `autoFocus` option.
- Fixed the split button: its menu now anchors to the button and honors
  `hidden`, its main half rounds the correct corners in RTL, and the primary
  variant's divider is visible.

### Composed application shell

- Added `ntRenderAppShell`, `ntMountAppShell`, `ntCreateShellConfig` and
  `NT_SHELL_DEFAULT_LABELS`. The shell composes the configurable header,
  sidebar and footer. Each keeps its standalone markup and its own controller.
- Landmarks: banner, navigation, main, an optional complementary landmark, and contentinfo.
- A skip link that focuses main without changing the URL.
- A menu button that opens the sidebar drawer at the sidebar's own bound.
- `banner`, `content` and `aside` slots.
- A missing region removes its grid column.
- `update()` updates regions in place, and one `destroy()` releases every listener.
- Added the `app-shell-composed.css` stylesheet (`nt-app-shell--composed`), included in `styles.css`.
- Fixed: `.nt-skip-link` now casts its shadow only while it is visible. Before,
  the hidden link's shadow showed at the top edge of the viewport.

### Configurable footer

- Added `ntRenderFooter`, `ntMountFooter`, `ntCreateFooterConfig`,
  `ntFooterNavigationRegions`, `NT_FOOTER_VARIANTS`, `NT_FOOTER_REGIONS` and
  `NT_FOOTER_DEFAULT_LABELS`. They generate markup for the existing
  `.nt-footer` contract.
- Columns, legal links and social links all come from the navigation engine.
- Five variants: standard, raised, compact, minimal and custom.
- `start`, `end` and `bottom` slots.
- Copyright with an explicit year, so output stays deterministic.
- `footer.css` gained action entries, nested lists, social initials, slots, a
  disabled state, a single-column layout when only one part is present, and
  forced-colors underlines.
- Added `mail`, `globe`, `rss`, `code`, `message` and `video` to the
  navigation icon registry.

### Configurable sidebar

- Added `ntMountSidebar`, `ntRenderSidebar`, `ntCreateSidebarConfig`,
  `ntSidebarNavigationRegions`, `ntCreateSidebarState`, `NT_SIDEBAR_VARIANTS`,
  `NT_SIDEBAR_REGIONS` and `NT_SIDEBAR_DEFAULT_LABELS`. These build one
  configurable sidebar on the existing `nt-sidebar` styles, the
  `ntCreateSidebar` controller and the navigation engine.
- Nine variants (standard, compact, icons, collapsible, fixed, floating, drawer,
  rail, custom). Each can sit at the start or end edge.
- Six optional regions (brand, top, search, navigation, bottom, footer), with slot outlets.
- Multi-level groups, sections, dividers, badges, tooltips, and the active item with its parent trail.
- A remembered collapse preference, temporary expansion, viewport auto-collapse,
  and a drawer below a configurable bound.
- Added the `sidebar-frame.css` stylesheet (`nt-sidebar-frame` block), included in `styles.css`.
- `ntCreateNavKeyboard` accepts a `selectors` option so other markup can reuse
  its arrow-key behavior. The default `.nt-nav` behavior is unchanged.
  Visible entries now also skip `inert` and unrendered elements.
- Added a `close` icon to the navigation icon registry.

### Configurable header

- Added `ntCreateHeaderConfig`, `ntHeaderNavigationRegion`, `NT_HEADER_VARIANTS` and
  `NT_HEADER_DEFAULT_LABELS`. The unified header can now be configured with
  sensible defaults, seven variants (dashboard, public, minimal, auth,
  transparent, compact, custom), region toggles and feature toggles. Menus come
  from the navigation engine.
- The unified header gained:
  - optional search (action or form), help and settings controls;
  - branding modes (logo-only, text-only), logo size and per-theme logo variants;
  - a platform label;
  - entry badges, new-tab links and labelled panel sections for nested submenus;
  - slot outlets for framework content, kept across updates;
  - `unavailable` and `expired` session states, plus account detail and
    subscription status;
  - `fixed` positioning.
- `ntToHeaderNavigation` now turns nested groups into labelled panel sections
  instead of flattening them. It also carries badges and new-tab targets.
- `ntCreateNavigation` engines expose `regionConfig(name)`.
- Fixed: breadcrumb `leading` hrefs are validated like other links.
- Existing `NtHeaderConfig` objects render unchanged.

### Navigation engine

- Added `@neetechs/ui/navigation`: one typed menu model for header, sidebar,
  footer, breadcrumbs and context menus. It covers routes, external links,
  registered actions, nested groups, sections, dividers, badges, translation
  keys, icons and permission/role/flag visibility.
- Validation rejects duplicate ids, circular references, excessive depth,
  conflicting destinations and unsafe URLs, and reports issues without
  throwing.
- Regions compose defaults and custom menus with `default`, `append`,
  `prepend`, `replace` and `none`.
- `ntCreateNavigation` adds runtime updates (add, remove, labels, icons,
  badges, disabled, hidden) with per-region change notifications, active
  route matching with parent highlighting, and per-engine action, condition
  and icon registries. Remote configurations cannot run code.
- Renderers (tree, icon rail, horizontal, header bar, menu, breadcrumb),
  keyboard handling with RTL support, a context menu and DOM mounting, plus
  the `.nt-nav` component styles.
- Added `ntToHeaderNavigation` and `ntFromHeaderNavigation` to bridge the
  existing unified header.

### Appearance manager

- Added `createAppearanceManager`: configuration (theme, theme locking,
  available themes, accent, density, branding, persistence), custom theme
  registration, validation with fallback and reported issues, subscriptions
  and reset, built on the existing appearance controller. High contrast and
  forced colors keep precedence over custom themes and brand colors.
- Added memory, local and application-provided storage adapters
  (`ntCreateMemoryAppearanceStorage`, `ntGetLocalAppearanceStorage`).
- Added server rendering (`ntRenderAppearanceRoot`) and extended
  `ntAppearanceBootstrapScript` with custom themes and branding.
- Added appearance controls: theme switcher, theme cards, theme menu,
  density and accent selectors, brand color controls, preview, reset, panel
  and icons, with `ntMountAppearanceControls` and a header menu bridge, plus
  the `.nt-appearance-*` pattern classes.
- Added `nt`-prefixed aliases for the appearance functions and unified the
  deprecated `NtThemeName`, `NtAccentName` and `NtDensityName` types with
  the appearance types.

### Design tokens and visual identity

- Added the obsidian and amber primitive ramps; the dark theme and the dark
  orange accent now reference primitives instead of literals (same values).
- Split dimension tokens into `size.css`, `icon.css` and `layout.css`, and added
  component tokens for header, sidebar, footer, button, input, card and the
  brand mark under `tokens/components/`.
- Added the brand color layer (`data-nt-brand` with `--nt-brand-primary`,
  `--nt-brand-primary-contrast`, `--nt-brand-accent`), corner style presets
  (`data-nt-radius`, `--nt-radius-scale`), `--nt-font-heading`, the highlight
  role family and `.nt-badge--highlight`. High contrast and forced colors keep
  precedence over brand colors.
- Added `ntCheckBrandContrast`, `ntContrastRatio`, `ntParseColor` and
  `ntRelativeLuminance` to `@neetechs/ui/appearance`.
- Added the generated token reference, customization contract and visual
  identity docs.
- Package: TypeScript sources, source maps, declaration maps and internal
  planning docs are no longer published (dist ships JS and `.d.ts`; CSS is
  still served from `src/`). Packed size dropped from 497 kB to 329 kB.
- Fixed crowded unified-header labels at desktop widths and declared defaults
  for the header panel runtime properties.

### Unified global header (development preview)

- Added framework-independent ntRenderHeader and ntMountHeader, shared branding
  and logo export, typed account states, configurable ecosystem navigation,
  optional app switcher, appearance/language preferences, notifications summary,
  and mobile drawer account parity.
- Added host-owned action and router delegation, SSR-safe rendering, shared
  avatar fallback, and scoped responsive/RTL/accessibility styling.
- Added Angular 20, React 18 and plain HTML/JavaScript integration references.
- Fixed package validation to resolve exported assets without importing PNG as JS.
- No application cutover or npm release is implied. Full package, framework and
  browser verification remains pending; see docs/unified-header-release.md.


Additive changes on top of the published 0.1.0 contract (no classes, tokens,
exports, or behaviors removed).

### Added
- Glass and motion (see `docs/glass-and-motion.md`), all opt-in:
  - Glass sidebar `.nt-sidebar--glass` with a 300ms rail morph that keeps icons in place,
    and `.nt-sidebar--cutout`: the current item is a light tab that runs into the sidebar
    edge with concave corners, settles into a centered tile in the rail, and joins the
    content panel in connected shells (LTR/RTL, high-contrast outline, forced-colors
    fallback). Hooks: `--nt-sidebar-cutout-surface`, `--nt-sidebar-cutout-fg`. Rail badges
    pin to the icon corner. New slots: `.nt-sidebar__search`, `.nt-sidebar__brand-action`,
    `.nt-sidebar__account` (+ `__account-avatar`, `-text`, `-name`, `-meta`, `-action`).
  - `.nt-app-shell--dock-tablet` keeps the sidebar docked down to 40rem;
    `ntCreateSidebar` detects it and moves its off-canvas query to `ntViewportQuery('sm')`.
    The controller no longer applies the rail class while the sidebar is off-canvas.
  - Roles `--nt-glass-selected-bg` and `--nt-glass-selected-fg` in all three themes.
  - Shell: `.nt-app-shell--glass` (ambient frame, solid content panel) and
    `.nt-app-shell--connected` (sidebar and panel joined into one frame).
  - Glass material roles in all three themes (`--nt-glass-bg`, `-bg-strong`, `-border`,
    `-highlight`, `-item-bg`, `-item-hover`, `-ambient-start`, `-ambient-end`, `-backdrop`)
    and `--nt-glass-blur`, `--nt-glass-blur-strong`, `--nt-glass-saturate`; solid under
    high contrast, `prefers-contrast: more`, reduced transparency, and forced colors.
  - `utilities/glass.css` (`.nt-glass`, `--strong`, `--floating`, `--interactive`,
    `.nt-glass-backdrop`), `.nt-card--glass`, `.nt-card--lift`, `.nt-panel--glass`,
    `.nt-command-palette--glass`.
  - `ntCreateSelectionIndicator()` with `.nt-tabs--sliding` and
    `.nt-segmented-control--sliding`.
  - Dock `.nt-dock` (`components/dock.css`) and floating action menu `.nt-fab`
    (`components/fab.css`, wired with `ntCreateMenuPopover`).
  - Motion tokens `--nt-duration-layout`, `--nt-ease-glide`, `--nt-ease-spring`,
    `--nt-motion-stagger`, `--nt-transition-selection`, `--nt-motion-selection`.
- MyAccount-referenced patterns (see `docs/NEETECHS_UI_UPGRADE_PLAN.md`):
  - Profile header `.nt-profile-header` (`patterns/profile-header.css`): identity, handle,
    headline, detail line, completion meter, side column with actions and a next-step card.
  - Resource card `.nt-resource-card` + `.nt-resource-card-grid`/`-list`
    (`patterns/resource-card.css`) for providers, connected accounts, files, and keys.
  - Editor workspace `.nt-editor-workspace`, `.nt-editor-pane`, `.nt-editor-status`
    (`patterns/editor-workspace.css`) and document preview `.nt-document-preview`
    (`patterns/document-preview.css`) with print geometry.
  - Choice card `.nt-choice-card` + `.nt-choice-group` (`components/choice-card.css`).
  - Disclosure `.nt-disclosure` + `.nt-disclosure-group` (`components/disclosure.css`).
  - `.nt-button--link`, `.nt-avatar--2xl`, `.nt-avatar--editable` + `__overlay`,
    `.nt-badge--info`, `.nt-card--edge`, `.nt-progress--reveal`, `.nt-stat--split`
    (`__body`, `__aside`).
  - Settings navigation: current-item bar, `aria-current="true"|"location"|"step"`,
    `__nav-label`, `__nav-status` (`--complete`, `--attention`, `--error`), `__nav-count`,
    `__nav-group`, `__nav-title`, `__nav--surface`, `.nt-settings-layout--sticky-nav`.
  - Tokens (all three themes): `--nt-document-canvas`, `--nt-document-paper`,
    `--nt-document-ink`, `--nt-document-ink-muted`, `--nt-document-rule`.

### Changed
- Overlay motion: entrances use `--nt-ease-enter`, exits `--nt-ease-exit`; drawers slide in
  over `--nt-duration-layout`; toasts enter with `--nt-ease-spring`.
- Navbar current and hover indicator is an underline that grows from the center (it was
  an instant inset shadow).

### Fixed
- Exit animations of dialogs, drawers, dropdowns, tooltips, popovers, and the command
  palette never played because the behaviors hide the overlay in the same frame; overlays
  now keep `display` for the exit duration where `allow-discrete` transitions are supported.
- Sidebar group wrappers clipped the focus ring of their items.
- Calendar week grid: weekday, time, and event-time labels use secondary text (muted text
  measured 4.26–4.39:1 on the light muted surfaces); the scrolling body has a focus ring
  for `tabindex="0"`.
- Glass sidebar (unreleased): RTL/responsive gate failures, a cutout that could not reach
  the content panel, rail-morph jumps, and fixed-position descendants trapped by
  `backdrop-filter`.
- Light-theme contrast: descriptions in tinted alerts and eyebrow/subtitle/meta text in
  muted or tinted cards now use secondary text (muted text measured 4.23–4.34:1 there).
- `.nt-badge--neutral` and the base/draft `.nt-billing-status` use the neutral tone roles
  (muted text on the muted surface measured 4.34:1 in the light theme).

## 0.1.0 — 2026-11-15

### Added
- Soft navy dark palette with blue as the default brand accent (`--nt-bg-app: #202d42`,
  `--nt-accent: #528ef5`). Orange, green, purple, and neutral accents remain selectable.
- Site chrome (see `docs/site-chrome.md`):
  - Header: `.nt-header__brand`, `__logo`, `__brand-name`, `__nav`, `__account`
    (+ `__account-name`, `__account-chevron`), `.nt-header--sticky`.
  - Navbar: `.nt-navbar` (`@neetechs/ui/shell/navbar.css`) + `ntCreateNavbar()`
    disclosure navigation (Escape/focus restore, outside click, focus-out, arrow keys, RTL).
  - Account dropdown: `ntCreateAccountMenu()` over the existing profile-menu pattern.
  - Mobile navigation: `.nt-mobile-nav--drawer` + `ntCreateMobileNav()` (modal drawer,
    closes on navigate/backdrop/desktop resize, RTL edge, safe areas).
  - Footer: `.nt-footer` (`@neetechs/ui/shell/footer.css`), container-query layout.
- Button group: `.nt-button-group` (`--attached`, `--vertical`, `--full`, `--sm`, `--lg`).
- Popover: `.nt-popover` + `ntCreatePopover()` (implements `NtDisclosureController`).
- Appearance: `ntAppearanceBootstrapScript()` / `ntApplyInlineAppearance()` pre-paint
  bootstrap (no theme flash) and `AppearanceController.updatePreference(partial)`.
- Coarse-pointer 44px targets for header, navbar, mobile nav, footer, and popover controls.
- Docs: `components.md` catalog, `site-chrome.md`, `layering.md`, `design-system-audit.md`,
  0.0.4 → 0.1.0 consumer migration with per-app bridge analysis, `CONTRIBUTING.md`.
- `NEETECHS_UI_VERSION` is generated from `package.json` at build time (`src/version.ts`).
- Quality gates: `check:package` (packs, rejects development artifacts, installs into a
  clean consumer, resolves every export, size budget), `check:docs` (every class/import/CSS
  path in docs exists), `check:api` (no public export, CSS file, class, token, or JS binding
  removed; baseline in `api/public-api.json`, verified against published 0.0.4).

- Billing-referenced workspace upgrade (see `docs/NEETECHS_UI_UPGRADE_PLAN.md`):
  - Stat (KPI) card `.nt-stat` + intrinsic `.nt-stat-grid` (`components/stat.css`): tone bar,
    icon tile, tabular value, trend delta, tones, `--tinted`, `--emphasis`, `--wide`,
    `--sm`/`--lg`, interactive/selected states, and `aria-busy` loading without layout shift.
  - Description list `.nt-description-list` (`components/description-list.css`): responsive
    grid, `--inline` totals with dividers, `--boxed` breakdown tiles, emphasized rows.
  - Record list `.nt-record-list` / `.nt-record` (`patterns/record-list.css`): navigable
    rows with indicator, meta, end-aligned value, direction-aware chevron, container-query
    stacking, selected bar, `--divided`, `--compact`.
  - Page patterns: `.nt-page-header--surface` (document action bar), `--compact`,
    `__title-row`, `__status`; `.nt-page-toolbar--surface` filter panel with `__fields`
    and `__actions`; `.nt-page-section__eyebrow`.
  - Workspace sidebar: collapsible groups (`.nt-sidebar__group`, `__group-trigger`,
    `__group-items`, `__group-inner`, `__group-label`, `__group-chevron`), animated active
    indicator, `.nt-sidebar--floating`, standalone `.nt-sidebar--collapsed` rail.
  - App shell: `.nt-app-shell--offcanvas` (same sidebar slides in below 64rem),
    `.nt-app-shell--inset`, `.nt-app-shell__menu-toggle`, `.nt-app-shell__collapse-toggle`,
    `[data-nt-sidebar-close]`, animated rail width.
  - `ntCreateSidebar()` (`@neetechs/ui/behaviors`): rail with persisted preference,
    disclosure groups, modal off-canvas mode (focus trap, Escape, outside click, scroll
    lock, inert background, focus return, close on navigate and on desktop resize).
  - Cards: `.nt-card--selected` (and `aria-selected`/`aria-pressed`/`aria-current`/
    `aria-checked`), `--info`, `--accent`, `--padded`, pressed state for `--interactive`.
  - Buttons: pending state keeps the button width when the label is wrapped in
    `.nt-button__content`; success and error states play one halo pulse.
  - `.nt-skip-link` (shared skip-to-content link).
  - Billing domain: `.nt-billing-metric__accent`, `--info`, `--prominent`;
    `.nt-billing-document__title-row`, `__status`; generic `.nt-billing-status` tones;
    `.nt-billing-amount-list--divided`, `.nt-billing-amount-row--grand`.

### Changed
- Collapsed sidebar rail labels are now visually hidden instead of `display: none`, so
  icon-only items keep their accessible names (no visual change).
- Active sidebar items show an inline-start indicator bar in addition to the selection fill.
- Skeleton shimmer sweeps in the reading direction under RTL.
- `.nt-header` now establishes its own layer (`position: relative; z-index: var(--nt-z-header)`
  at zero specificity), so header dropdowns always paint above page content. Inside
  `.nt-app-shell__header` the shell's sticky positioning still applies.
- Dark theme default palette is the soft navy set (intentional visual change; consumers'
  bridges already emulate it).

### Fixed
- Dark theme + purple accent focus ring now meets non-text contrast requirements.
- `NEETECHS_UI_VERSION` reported `0.0.2` in the published `0.0.4` package; it now always
  matches the published version.
- Broken regular expressions in the brand-palette unit test that failed CI and blocked
  every release since `0.0.4`.
- Arabic heading browser test no longer treats harmless font-metric overflow (installed
  Noto Sans Arabic) as clipping.

- README samples that used non-existent classes (`nt-field__hint`, `nt-field--error`,
  `nt-shell-main`).

### CI
- Pushes to `main` run the full verification gate (static contracts, build, unit tests,
  Playwright, package check) but no longer publish automatically. Publishing requires a
  manual `workflow_dispatch` run with `publish: true`.

## 0.0.4 — 2026-07-14
- Responsive and page-pattern updates.

## 0.0.3 — 2026-07-13
- Automated npm release configuration.

## 0.0.2 — 2026-06-26
- Initial public package.
