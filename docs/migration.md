# Migration guide

## Packaging (Phase 14)

- `src/` is no longer in the published package. Replace `@neetechs/ui/src/...` file paths with the package exports (for example `@neetechs/ui/styles.css`) or `@neetechs/ui/neetechs-ui.css`. Export names are unchanged.

## Hardening (Phase 13)

- Light-theme `--nt-text-muted` changed from `#64748b` to `#526077`. Text using it
  is slightly darker; apps that pin the old value in their own overrides keep
  failing contrast on tinted surfaces.
- Bottom drawers read `--nt-keyboard-inset` (default `0rem`); nothing changes
  unless you call `ntTrackKeyboardInset()`.

## Page templates (Phase 12)

- `.nt-table` column headers use `--nt-text-secondary` and `tbody th` row
  headers use the primary color on the surface background. Override if you
  styled row headers yourself.
- `.nt-template` is new and opt-in.

## Overlays (Phase 11)

- `.nt-tooltip__content` now accepts pointer events (WCAG 1.4.13). If the
  tooltip overlapped a clickable control you relied on, position it with the
  `data-side` and alignment attributes.
- A modal that is nested in the DOM order after another open modal's backdrop
  is no longer inert. No markup change is needed.
- Menus that contain `.nt-menu__submenu-host` do not scroll.

## Data components (Phase 10)

- Data grid column headers use `--nt-text-secondary` instead of the muted text
  color (contrast fix); row headers (`tbody th`) use the primary text color and
  the surface background. Override these if you styled row headers yourself.
- `.nt-data-grid--adaptive` and `.nt-data-grid__error` are new and opt-in.

## Form components (Phase 9)

- `.nt-field` now lives in `components/field.css`; `components/input.css` still
  includes it, so nothing changes for existing imports.
- `.nt-step-indicator` rules moved into `components/stepper.css` with unchanged
  styles. Both class families work; prefer `.nt-stepper` in new code.
- `ntCreateCalendarGrid` arrow keys now move across the whole grid and skip
  disabled dates. In a grid with no disabled dates, the only difference is
  that ArrowDown on the last, partial row no longer jumps to the final date.
- The split button's menu is positioned from the button and respects `hidden`.
  Markup that worked around the old behavior (a positioned wrapper, a manual
  `display: none`) keeps working.

## Composed application shell (Phase 8)

The composed shell is opt-in and uses the new `nt-app-shell--composed`
modifier. Existing `.nt-app-shell` layouts are unchanged. See
[app-shell-composition.md](./app-shell-composition.md).

- `.nt-skip-link` no longer has a box shadow while it is hidden; the shadow
  appears on focus. Pages that relied on the shadow at rest need no change.

## Configurable footer (Phase 7)

Hand-written `.nt-footer` markup renders exactly as before. The only rule
change: an `.nt-footer__inner` that contains only a brand or only a
navigation block now uses one column at every width, instead of leaving an
empty grid column. See [footer-configuration.md](./footer-configuration.md)
for the generated footer.

## Configurable sidebar (Phase 6)

Existing `.nt-sidebar` markup and `ntCreateSidebar` work unchanged.

- The new API is additive; see [sidebar-configuration.md](./sidebar-configuration.md).
- `ntCreateNavKeyboard` now skips entries inside `[inert]` and entries that are not rendered (`display: none`). Collapsed groups were already hidden, so menus built with `ntRenderNavTree` behave as before.
- The options type for the configurable sidebar is `NtConfigurableSidebarOptions`. `NtSidebarOptions` still names the `ntCreateSidebar` controller options.

## Configurable header (Phase 5)

Existing `NtHeaderConfig` objects render unchanged.

- New header fields are optional; see [header-configuration.md](./header-configuration.md).
- `ntToHeaderNavigation` now renders nested groups as labelled sections in the dropdown instead of merging their entries into the parent list. Code that read `group.children` for deeper entries should also read `group.sections`.
- `ntMountHeader` no longer requires a navigation bar or mobile drawer when `regions` is set; legacy configurations still render both.

## Navigation engine (Phase 4)

Nothing existing changed behavior. The unified header keeps its navigation shape.

- To manage header menus with the shared engine, convert with `ntFromHeaderNavigation` and render back with `ntToHeaderNavigation` (see [navigation.md](./navigation.md)).
- Hand-written sidebar or footer link lists can move to `ntRenderNavTree` / `ntMountNavigation` and the `.nt-nav` classes.
- Menu visibility rules (`visibleWhen`) only hide entries; keep authorization on the backend.

## Appearance manager (Phase 3)

Nothing existing changed behavior. `createAppearanceController` and the cookie, cache and bootstrap contracts are unchanged; the manager is built on them.

- Applications that configured appearance by calling the controller and then setting `--nt-*` properties or `data-nt-*` attributes themselves can move to `createAppearanceManager` (see [appearance-manager.md](./appearance-manager.md)). It validates values, handles high-contrast precedence and persists per-application choices.
- Hand-written theme pickers can be replaced with the appearance controls or, in Angular, with `@neetechs/angular/appearance`.
- Prefer the `nt`-prefixed function names (`ntCreateAppearanceController`, `ntBootstrapAppearance`, and so on). The unprefixed names remain exported.
- `NtThemeName`, `NtAccentName` and `NtDensityName` are now aliases of the appearance types. `NtThemeName` still includes `'high-contrast'`; the accent and density aliases keep the same values.

## Design tokens and visual identity (Phase 2)

No token was renamed or removed, and default rendering is unchanged. What is new:

- Token files were split: `spacing.css` now holds only the space scale; control and target sizes moved to `size.css`, icon sizes to `icon.css`, and header height, sidebar widths and content width to `layout.css`. Importing `@neetechs/ui/tokens.css` still provides all of them.
- Semantic radius roles are now `calc(<scale value> * var(--nt-radius-scale))`. Reading the custom property with `getComputedStyle` returns the `calc()` expression; resolved element radii are unchanged.
- Component tokens (`--nt-header-*`, `--nt-sidebar-*`, `--nt-footer-*`, `--nt-button-*`, `--nt-input-*`, `--nt-card-*`, `--nt-brand-mark-*`) are the supported per-component override surface. Replace overrides of shared roles scoped to one component, such as `--nt-bg-surface` on a card wrapper, with the component token (`--nt-card-bg`).
- Apps that overrode `--nt-accent` or `--nt-action-primary-*` for branding should move to `--nt-brand-primary` with `data-nt-brand` (see [customization.md](./customization.md)). Derived hover, focus and selection colors then stay consistent, and high contrast keeps precedence.
- Headings (`h1` to `h6`) now read `--nt-font-heading`, which defaults to `--nt-font-sans`. The selector has zero specificity, so existing heading font rules still win.
- New: `.nt-badge--highlight` and the `--nt-highlight*` role family for secondary brand emphasis.

## Upgrading consumers from 0.0.4 to 0.1.0

0.1.0 is backward compatible: `npm run check:api -- --compare <extracted 0.0.4>`
confirms that no export path, CSS file, `nt-` class, `--nt-` token, or JS
binding from 0.0.4 was removed. Intentional visual change: the dark theme uses
the soft navy palette and blue is the default accent. Every consumer already
emulates this with a local "bridge".

Do not upgrade a consumer until 0.1.0 is published to npm. Then, per app:

1. `npm install @neetechs/ui@0.1.0` and build.
2. Delete the palette bridge rules listed below (they now equal package values).
3. Keep app-specific overrides that are deliberate (listed as *keep*).
4. Optional: replace a hand-written header/footer/account menu with
   [site chrome](./site-chrome.md); replace any local header z-index fixes with
   the package's header layer (see [layering.md](./layering.md)).
5. Optional: add the pre-paint bootstrap (`ntAppearanceBootstrapScript()`) to
   `index.html` to remove the startup theme flash.

Bridge analysis: each bridge declaration was resolved in Chromium against the
0.1.0 package under the same root attributes (dark, blue, normal contrast).

| App | Bridge file | Identical to 0.1.0 (delete) | Different |
|---|---|---|---|
| Neetechs_Myaccount | `src/styles.scss` (dark + dark/blue rules) | 47 / 47 | none |
| Neetechs_Apply | `src/styles.scss` | 50 / 51 | `--nt-text-label-xs: var(--nt-text-label-sm)` (*keep*: deliberate larger micro-labels) |
| Neetechs_Billing | `src/styles.scss` | 50 / 52 | `--nt-text-label-xs` (*keep*, as Apply); `--nt-selection-border` 0.5 alpha vs package 0.9 (*review*: delete to adopt the package's stronger, more accessible selection border) |
| Neetechs_AI | `src/styles/brand-theme.css` | 45 / 49 | `--nt-bg-header` 0.94 vs 0.92 alpha, `--nt-border-muted` 0.30 vs 0.27, `--nt-text-muted` `#cbd9ea` vs `#d1e0f2`, `--nt-selection-border` 0.5 vs 0.9 (*review*: near-identical; delete for consistency unless the AI shell needs them) |
| Neetechs_devices | — | no bridge | — |

Header layer: `.nt-header` now sets `position: relative; z-index: var(--nt-z-header)`
at zero specificity. Billing's `.site-header` already applies exactly this
locally (removable after upgrading); devices' sticky `:host` header and Billing's
fixed mobile header keep their own positioning because class selectors win.
`.nt-header` was already a stacking context (`backdrop-filter`), so drawers
nested inside it are unaffected; their containing layer moves from 0 to 200.

Non-token parts of the bridges stay in the apps: MyAccount's `--brand-rgb`
(used by app SCSS for `rgba()` mixing), global element resets, skeleton and
animation helpers, and `.field-error`/`.form-error` app classes. `--brand-rgb`
can later be retired by mixing the semantic accent directly, which also follows
accent and theme changes automatically:

```css
.example-highlight {
  background: color-mix(in srgb, var(--nt-accent) 16%, transparent);
}
```

## Appearance migration

## Page patterns, workflows, and content (Prompt 10)

No public class was removed. New structural patterns are additive: `.nt-page-header`, `.nt-page-toolbar`, `.nt-page-body`, `.nt-page-section`, `.nt-page-footer-actions`, `.nt-form` (+ rows/sections/actions), `.nt-settings-layout`, `.nt-settings-section`, `.nt-master-detail`, `.nt-workflow`, `.nt-step-indicator`.

```html
<!-- Before: ad-hoc page heading and mixed action row -->
<div class="nt-cluster nt-cluster--between">
  <h1>Invoices</h1>
  <div><button class="nt-button nt-button--primary">New</button></div>
</div>

<!-- After: page anatomy with specific labels and action hierarchy -->
<header class="nt-page-header">
  <div class="nt-page-header__main">
    <h1 class="nt-page-header__title">Invoices</h1>
  </div>
  <div class="nt-page-header__actions">
    <button class="nt-button nt-button--secondary">Export invoices</button>
    <button class="nt-button nt-button--primary">Create invoice</button>
  </div>
</header>
```

Multi-column form markup migrates from `.nt-grid--2` to `.nt-form__row--2` inside `.nt-form` so columns respond to the form's own width. Generic labels (`Submit`, `OK`, `Are you sure?`) in owned fixtures are rejected by `npm run check:content`; see [content-and-terminology.md](./content-and-terminology.md) for replacements. See [page-patterns-and-workflows.md](./page-patterns-and-workflows.md) for list/detail/settings/master-detail/workflow composition.

## Responsive and adaptive architecture (Prompt 9)

No public class was removed; behavior changes are listed here.

- **Breakpoints**: hardcoded px queries were normalized to the documented rem scale (`640px → 40rem`, `760px → 48rem`, `480px → 30rem`). At default font size these are identical; with browser text scaling, layouts now shift consistently. `--nt-breakpoint-xs` changed from `0` to `30rem` (small-phone bound).
- **Container queries**: shell content, dialog/drawer bodies, tables, data grids, forms, and the AI panel are query containers. Add `.nt-region` to dashboard columns and split panes so nested components adapt; markup without containers keeps the viewport fallbacks.
- **Sidebar → adaptive shell**: below `64rem` the sidebar column is removed and navigation must render through `.nt-mobile-nav` + `ntCreateDrawer` (same data, drawer semantics). The header's `.nt-header__mobile-trigger` rule now wins over `.nt-header__action` regardless of class order.
- **Tables**: opt into priority columns (`.nt-table__cell--secondary/--tertiary`) and row details (`.nt-table__details*`); scrollable `.nt-table-container` should get `tabindex="0"` + an accessible name.
- **Data grid**: new `--constrained` mode (automatic below a 48rem container) and `.nt-data-grid__record-list` mobile record mode — render list *or* table, never both. Resize handles disappear on coarse pointers.
- **Calendar**: `.nt-calendar-agenda` (new) is the phone view; the day timeline no longer forces 36–42rem min-width. Month/week grids stay desktop views inside scrollers.
- **Viewport height**: any `100vh` sizing now pairs with `100dvh`; use `.nt-fill-viewport(--fixed)` and the safe-area utilities for full-height and edge-anchored surfaces (AI composer, sticky footers).
- **Hover**: move hover-revealed row/card actions to the `.nt-hover-reveal-scope` / `.nt-hover-reveal` contract so they stay visible on touch.
- Validation: `npm run check:responsive` rejects px/undocumented media breakpoints, plain `100vh`, and undocumented `min-width ≥ 30rem`. See [responsive-and-adaptive-design.md](./responsive-and-adaptive-design.md).

## States, feedback, and recovery (Prompt 8)

No public state class was removed. Adopt the canonical state contract incrementally:

```html
<!-- Before: still styled for compatibility, but modifier-only state is not behavior -->
<button class="nt-button nt-button--primary nt-button--loading">Save changes</button>

<!-- After: native name stays visible; behavior owns pending state -->
<button class="nt-button nt-button--primary" data-nt-state="pending" aria-busy="true">
  Save changes
</button>
```

Use `ntCreateAsyncAction()` for owned action controls that need duplicate-activation prevention, `aria-busy`, success/error transition, cancellation only when a real `AbortSignal` exists, and listener cleanup. Do not set native `disabled` merely because a request is pending.

Use `ntCreateFormController()` with `ntConnectField()` and `ntFocusErrorSummary()` for forms that need touched/dirty tracking, duplicate-submit prevention, error-summary focus, and failure that preserves entered data. Applications still own validation rules, server errors, routing, and persistence.

Use `.nt-content-state` plus `data-nt-content-state` for new loading, empty, error, offline, unauthenticated, forbidden, not-found, maintenance, and success regions. Existing `.nt-empty-state`, `.nt-error-state`, and `.nt-loading-state` remain compatible public patterns.

Use `ntCreateToastController()` only for brief noncritical feedback or recoverable errors that can be safely dismissed. Critical blocking failures belong in inline state, an alert/banner, a form summary, or a confirmation/result dialog, not only a disappearing toast.

See [states-feedback-and-recovery.md](./states-feedback-and-recovery.md) for the state dimensions, feedback-channel matrix, confirmation levels, AI write-action states, unsaved-change patterns, and recovery rules.

## Component consolidation (Prompt 7)

No public import path was removed. Migrate deprecated aliases without changing product behavior:

```ts
// Before: still compatible
import { ntCreateModal } from '@neetechs/ui';
const controller = ntCreateModal({ dialog, backdrop, title });

// After: canonical
import { ntCreateDialog } from '@neetechs/ui';
const controller = ntCreateDialog({ dialog, backdrop, title, modal: true });
```

```ts
// Before: still translated
ntCreateDrawer({ drawer, side: 'right' });

// After: direction-aware
ntCreateDrawer({ drawer, placement: 'inline-end' });
```

Replace `.nt-modal*` markup with `.nt-dialog*` and `@neetechs/ui/components/modal.css` with `@neetechs/ui/components/dialog.css` during the 0.x migration window. Replace `.nt-right-drawer*` with `.nt-drawer*` plus `.nt-drawer--inline-end`; its old CSS path remains resolvable. Workspace-switcher classes and path remain supported but now resolve to the shared company/workspace switcher source.

Use `ntCreateMenu` for application command menus and `ntCreateMenuPopover` when explicitly choosing menu versus listbox semantics. `ntCreateDropdown` still delegates to the same controller. Use the newly functional `table.css` for native read-only tables; do not migrate a semantic table to data grid unless it needs two-dimensional interaction.

See [component-architecture.md](./component-architecture.md) for the complete matrix and 0.x deprecation policy.

## Native direction and localization utilities (Prompt 6)

Set `lang` and `dir` on the document or localized section; do not add `data-nt-rtl`. Replace physical customization with logical properties. Prefer drawer `placement: 'inline-start' | 'inline-end'` for localized placement; deprecated `side` and physical `left/right` remain compatible. Mark only directional arrows with `.nt-icon--directional`, wrap unknown text with `dir="auto"`/`.nt-bidi-auto`, and isolate code/URLs/IDs with `.nt-technical-value`. Locale display helpers from `@neetechs/ui/localization` require an explicit locale.

## Accessibility behavior migration (Prompt 5)

Existing CSS classes and package export paths remain available. Adopt the strengthened contracts incrementally:

- Replace clickable generic elements with native buttons/links. CSS classes alone are not interaction contracts.
- Use `ntCreateTabs`, `ntCreateDataGrid`, and `ntCreateCalendarGrid` for documented composite keyboard behavior. Keep display-only data as semantic tables.
- Dialogs and modal drawers now isolate background branches, use nested overlay/focus stacks, and restore focus after inert state is removed. Destroy controllers during teardown.
- Nonblocking drawers opt into `modal: false` with `role: 'region'` or `'navigation'`.
- Dropdown behavior declares `menu` or `listbox`, supplies typeahead, skips disabled items, and returns focus on Escape. Navigation links stay in a labelled nav.
- `ntConnectField` establishes stable label/help/error references and `ntFocusErrorSummary` moves focus after validation; neither invents copy.
- `ntCreateAnnouncer` and `ntConfigureToastSemantics` provide deliberate polite/assertive feedback. Do not make every error-styled block an alert.
- Controls now expose at least a 40px dense target and 44px primary/icon target. Review layouts that assumed a 32px clickable box.
- Unsafe `outline: none/0` fails `npm run check:a11y`; semantic contrast is checked across light/dark and every accent.

No public class was renamed. New behavior exports are additive. Visually review restored rings, stronger boundaries, and larger targets in constrained layouts.

## Theme-only to complete appearance

```ts
// Before (still compatible)
const theme = createThemeController();
theme.initialize();
theme.setPreference('dark');

// After
const appearance = createAppearanceController();
appearance.initialize();
appearance.applyResolvedPreference({
  theme: 'dark',
  accent: 'orange',
  density: 'comfortable',
  reduceMotion: 'system',
  highContrast: 'system',
}, { source: 'backend' });
```

Permanent changes belong in MyAccount/the shared backend. The controller cache is bootstrap-only.

## High contrast

Replace deprecated `data-nt-theme="high-contrast"` with a light/dark theme plus `data-nt-contrast="high"`, preferably by setting the typed `highContrast` preference through the controller.

## Persistence

The `nt_theme` cookie and `nt_theme_preference` cache key remain readable. A versioned cookie payload and `nt_appearance_preference` cache add accent, density, motion, and contrast. Raw theme cookies expand with safe defaults. Do not create another application-local key.
