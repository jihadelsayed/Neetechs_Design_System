# Phase 1 design audit: target architecture

Status: proposal. Nothing on this page is implemented unless the text says
"exists". The design philosophy is **standardized by default, customizable
through configuration, extensible without modifying the original components.**

Inputs: [INVENTORY.md](./INVENTORY.md) and [FINDINGS.md](./FINDINGS.md).

## 1. Decisions

| # | Decision | Rationale |
|---|---|---|
| D1 | `@neetechs/ui` stays the **only** design system. Framework-free CSS, tokens, behaviors, config model and pure renderers live there. | It is already mature (176 unit tests, 16 browser specs, 11 static gates). A second system (for example the empty SDK `docs/website` styles) would split the ecosystem. |
| D2 | Angular components live in `Neetechs_SDK/packages/angular`, exposed as a **secondary entry point `@neetechs/angular/ui`**, with `@neetechs/ui` as a peer dependency. | Meets "Angular-specific code only in the SDK adapter". A secondary entry keeps the root `@neetechs/angular` (SDK client, guards) free of UI imports, so apps can use either one without the other. |
| D3 | Every shell region is **data → pure renderer → controller**, the pattern `ntRenderHeader` + `ntMountHeader` already uses. Sidebar and footer get the same treatment. | One proven pattern gives SSR-safe markup (deterministic strings), hydration-free mounting, and React/HTML/Angular adapters for free. |
| D4 | **One navigation model** (`NtNavItem` tree) drives the header navbar, the mobile drawer, the sidebar and the footer link columns. | Today the header has a typed model while the sidebar and footer have none, so every app hand-writes its menus (see consumer table in INVENTORY §3). |
| D5 | Customization happens through **declarative overrides on stable item IDs** (append, prepend, insertBefore, insertAfter, replace, disable, hide, remove) and **region modes** (`default`, `append`, `prepend`, `replace`, `disabled`). | Apps change the standard chrome without forking or editing it. IDs are already mandatory on header items. |
| D6 | **Slots are named, empty mount points** emitted by the renderer (`data-nt-slot="header.end"`). The core never accepts raw HTML or framework components; adapters project their own content into slot hosts. | Keeps the existing security stance (escaped, URL-validated markup only) and stays framework-independent. |
| D7 | Theme stays **orthogonal axes**: theme (light/dark/system) × contrast (normal/high/system) × accent × density × motion. "High contrast" is a contrast value, not a fourth theme. `[data-nt-theme='high-contrast']` remains as a deprecated alias. | This is what the appearance controller already implements; only the type and selector leftovers disagree (FINDINGS F-07). |
| D8 | Branding is **configuration plus a bounded token-override layer**: name, app name, logos per theme, and a small whitelisted set of `--nt-brand-*` inputs from which the semantic accent roles are derived. Apps never set semantic or primitive tokens directly. | Keeps the semantic-token law (`CLAUDE.local.md` §2) while allowing product colors. |
| D9 | The full shell is **opt-in**. Every component and region works standalone (CSS class contract + optional behavior), and `<nt-app-shell>` only composes them. | Requirement: "Do not force developers to use the complete application shell." |
| D10 | **Backward compatibility**: existing class names, data attributes, `NtHeaderConfig`, `ntMountHeader`, behaviors and CSS export paths stay. New APIs are additive; deprecations go through `compatibility.css`, `api/public-api.json` and a documented migration, removed only in a major version. | 11 apps already consume 0.4.x. `check:api` already enforces "nothing removed". |

## 2. Layering

```text
┌───────────────────────────────────────────────────────────────────────┐
│ Application (Angular / React / plain HTML)                            │
│   config: brand, navigation overrides, region modes, slot content      │
└───────────────┬───────────────────────────────────────────────────────┘
                │
┌───────────────▼───────────────┐   ┌────────────────────────────────────┐
│ @neetechs/angular/ui (SDK)    │   │ React / HTML reference adapters     │
│ provideNeetechsShell()        │   │ (docs/integrations, not packaged)   │
│ <nt-app-shell> <nt-header>    │   └────────────────────────────────────┘
│ <nt-sidebar> <nt-footer>      │
│ *ntSlot, router + i18n bridge │
│ thin wrappers for behaviors   │
└───────────────┬───────────────┘
                │ imports only public @neetechs/ui APIs
┌───────────────▼───────────────────────────────────────────────────────┐
│ @neetechs/ui (Design System, framework-free)                          │
│  L5 shell composition  ntRenderAppShell / ntMountAppShell              │
│  L4 regions            header · sidebar · footer (types→render→mount)  │
│  L3 engines            navigation engine · config/override resolver    │
│                        slot registry · brand resolver                  │
│  L2 behaviors          focus-trap, overlay, drawer, dropdown, ...      │
│  L1 CSS components     components/ patterns/ ai/ domain/               │
│  L0 foundations        tokens · themes · appearance · utilities · i18n │
└───────────────────────────────────────────────────────────────────────┘
```

Dependency rule: a layer may only import from layers below it. L1 CSS never
depends on L3+. `domain/` and `ai/` stay out of the shell layers.

## 3. Proposed module layout in `@neetechs/ui`

New folders are additive; existing paths keep working.

| Path | Single responsibility |
|---|---|
| `src/navigation/types.ts` | `NtNavItem` tree types (link, action, group, section, divider), shared by all regions |
| `src/navigation/resolve.ts` | apply `NtNavOverride[]` to a base tree; validate IDs; pure |
| `src/navigation/current.ts` | mark the current item and its ancestors from a URL/path matcher; pure |
| `src/navigation/validate.ts` | duplicate IDs, unsafe URLs, depth limit, empty groups |
| `src/config/shell-config.ts` | `NtShellConfig` and region config types |
| `src/config/region-mode.ts` | resolve `default/append/prepend/replace/disabled` per region and list |
| `src/config/brand.ts` | `NtBrandConfig` resolution (generalizes `unified-header.brand.ts`) |
| `src/slots/slots.ts` | slot name union, slot host markup, `ntGetSlot(root, name)` |
| `src/shell/header/render/*.ts` | split of `ntRenderHeader` into brand, desktop nav, mobile nav, account, choices, notifications sub-renderers |
| `src/shell/sidebar/sidebar.render.ts`, `sidebar.types.ts`, `sidebar.controller.ts` | config-driven sidebar (wraps existing `ntCreateSidebar`) |
| `src/shell/footer/footer.render.ts`, `footer.types.ts` | config-driven footer (static; no controller needed) |
| `src/shell/app-shell/app-shell.render.ts`, `app-shell.controller.ts` | composes regions, skip link, landmarks, content slot |
| `src/icons/` | general icon registry (promotes `unified-header.icons.ts`); closed set, decorative, `aria-hidden` |

## 4. Navigation engine (core)

```ts
// nt-docs-check: ignore  (proposed API, not implemented)
type NtNavItem =
  | { kind: 'link'; id: string; label: string; href: string; icon?: NtIcon; badge?: NtBadge;
      internal?: boolean; current?: boolean; disabled?: boolean; hidden?: boolean; description?: string }
  | { kind: 'action'; id: string; label: string; action: string; icon?: NtIcon; danger?: boolean; disabled?: boolean; hidden?: boolean }
  | { kind: 'group'; id: string; label: string; icon?: NtIcon; children: readonly NtNavItem[]; expanded?: boolean }
  | { kind: 'section'; id: string; label?: string; children: readonly NtNavItem[] }
  | { kind: 'divider'; id: string };

type NtNavOverride =
  | { op: 'append' | 'prepend'; parentId?: string; items: readonly NtNavItem[] }
  | { op: 'insertBefore' | 'insertAfter'; id: string; items: readonly NtNavItem[] }
  | { op: 'replace'; id: string; item: NtNavItem }
  | { op: 'update'; id: string; patch: Partial<Omit<NtNavItem, 'kind' | 'id'>> }
  | { op: 'disable' | 'hide' | 'remove'; id: string };

ntResolveNavigation(base, overrides): readonly NtNavItem[];   // pure, deterministic
ntMarkCurrent(tree, { path, match: 'exact' | 'prefix' }): readonly NtNavItem[];
```

Rules:

- IDs are unique per tree; an override that targets a missing ID is reported by
  `validate.ts` (dev warning) and otherwise ignored, never thrown at runtime in
  production.
- Depth: unlimited in the model; regions declare the depth they render. Header
  desktop: 2 levels (group → items) plus one nested flyout level. Sidebar: 3
  levels (section → group → group). Mobile drawer: unlimited, rendered as
  drill-down. Footer: 2 levels (column → links).
- `NtHeaderNavItem` (exists) becomes a compatible subset; an adapter function
  converts both ways, so `NtHeaderConfig.navigation` keeps working.
- Each region receives the same resolved tree plus a `region` filter
  (`showIn?: ('header' | 'sidebar' | 'mobile' | 'footer')[]` on items), so an app
  defines its menu once.

## 5. Region configuration and modes

```ts
// nt-docs-check: ignore  (proposed API, not implemented)
type NtRegionMode = 'default' | 'append' | 'prepend' | 'replace' | 'disabled';

interface NtShellConfig {
  id: string;
  brand: NtBrandConfig;
  navigation: { base?: 'neetechs' | 'none'; items?: readonly NtNavItem[]; overrides?: readonly NtNavOverride[] };
  header?:  { mode?: NtRegionMode; presentation?: 'standard' | 'sticky' | 'embedded'; account?: NtHeaderAccount;
              appearance?: NtHeaderChoiceMenu; language?: NtHeaderChoiceMenu; notifications?: NtHeaderNotifications;
              actions?: { mode?: NtRegionMode; items: readonly NtNavItem[] }; slots?: readonly NtHeaderSlotName[] };
  sidebar?: { mode?: NtRegionMode; collapsible?: boolean; initialCollapsed?: boolean; variant?: 'default' | 'floating' | 'glass';
              storageKey?: string | null; slots?: readonly NtSidebarSlotName[] };
  footer?:  { mode?: NtRegionMode; variant?: 'default' | 'compact' | 'raised'; columns?: readonly NtNavItem[];
              legal?: readonly NtNavItem[]; copyright?: string; social?: readonly NtNavItem[] };
  labels: NtShellLabels;          // all user-visible strings, supplied by the app (localized)
  direction?: 'ltr' | 'rtl';
  locale?: string;
}
```

Mode semantics, applied per region and per list (actions, footer columns, account items):

| Mode | Region | List |
|---|---|---|
| `default` | standard Neetechs region | standard items |
| `append` | standard region + content after it (slot `*.after`) | standard items, then app items |
| `prepend` | content before it (slot `*.before`) + standard region | app items, then standard items |
| `replace` | renderer emits only the slot host; adapter supplies the whole region | app items only |
| `disabled` | region not rendered; shell grid collapses (for example no sidebar column) | list not rendered |

## 6. Slots

Fixed, documented slot names (no free-form names, so markup stays predictable):

- Header: `header.start`, `header.center`, `header.end`, `header.mobile-drawer.end`.
- Sidebar: `sidebar.header`, `sidebar.before-nav`, `sidebar.after-nav`, `sidebar.footer`.
- Footer: `footer.start`, `footer.end`, `footer.bottom`.
- Shell: `shell.banner` (above header), `shell.content` (main), `shell.aside` (end drawer).

The renderer emits `<div class="nt-slot" data-nt-slot="header.end"></div>`
only for slots listed in config. Controllers must **preserve slot host elements
across `update()`**; today `ntMountHeader.update()` replaces all children
(`root.replaceChildren`), which would destroy projected content (FINDINGS F-05).

## 7. Theme, branding and localization

- Theme: keep `AppearanceController` and the pre-paint bootstrap. The shell
  config only *displays* choices (`appearance` menu); persistence stays with the
  host (MyAccount/Django), unchanged.
- Branding (`NtBrandConfig`): `name`, `appName`, `href`, `internal`,
  `logo: { light?: url; dark?: url; alt: string }`, `monogram`. Default logo
  resolves to the packaged asset, not a remote URL (FINDINGS F-11).
- Brand colors: a sanctioned override layer `[data-nt-brand]` that accepts
  `--nt-brand-accent` (and optionally `--nt-brand-accent-contrast`) and derives
  `--nt-accent*`, `--nt-action-primary-*`, focus and selection roles with
  `color-mix()` in all three themes. A JS helper validates contrast in dev.
- Localization: all strings arrive through `labels` (already the case for the
  header). Direction comes from config or `dir` on `<html>`; CSS already uses
  logical properties (`check:rtl` passes). Chevrons/drill-down icons mirror via
  `:dir(rtl)`. Numbers/dates use `src/localization`.

## 8. Responsive model

| Viewport | Header | Sidebar | Footer |
|---|---|---|---|
| Desktop ≥ 64rem | full navbar + disclosures | full or rail (collapsible) | columns |
| Tablet 40–64rem | mobile trigger, drawer | rail (`--dock-tablet`) or off-canvas | 2 columns (container query) |
| Mobile < 40rem | mobile trigger, drawer | off-canvas (modal, focus-trapped) | stacked |

One breakpoint source: `src/styles/tokens/breakpoints.css` + `ntViewportQuery`.
The header controller currently hard-codes `(max-width: 64rem)` (FINDINGS F-12).

## 9. Angular adapter (`@neetechs/angular/ui`)

| Piece | Responsibility |
|---|---|
| `provideNeetechsShell(config | () => config)` | DI token for the shell config; signal-based updates |
| `NtAppShellComponent` (`nt-app-shell`) | renders `ntRenderAppShell` on the server, mounts the controller in `afterNextRender`, `ngSkipHydration` on owned DOM, projects `<router-outlet>` into `shell.content` |
| `NtHeaderComponent`, `NtSidebarComponent`, `NtFooterComponent` | each usable alone (D9); promote `docs/integrations/angular/nt-header.component.ts` |
| `NtSlotDirective` (`*ntSlot="'header.end'"`) | registers a `TemplateRef`; the region component creates the embedded view and moves its root nodes into the slot host |
| `NtRouterBridge` | maps `onNavigate` to `Router.navigateByUrl`, feeds `ntMarkCurrent` from `NavigationEnd` |
| `NtAppearanceBridge` | wraps `AppearanceController` in a signal; SSR reads the cookie |
| Behavior wrappers | thin directives only where a controller is needed (dialog, drawer, dropdown, tabs, popover, data-grid). Pure-CSS components (button, badge, card, ...) need no wrapper; apps use the classes. |

Build: components need the Angular compiler. Switch `packages/angular` from
plain `tsc` to `ng-packagr` (partial Ivy compilation) or add a separate
ng-packagr build for the `ui` entry point. Peer range should cover the
consumers' Angular 20.1 lines (`^20.1.0`), see FINDINGS F-15.

## 10. Rejected alternatives

| Alternative | Why rejected |
|---|---|
| Angular components inside `Neetechs_Design_System` | violates `CLAUDE.local.md` law 1 and the framework-independence rule |
| Web Components (custom elements) as the core | SSR + declarative shadow DOM adds a second rendering model; the string-renderer + controller pattern already works with Angular SSR |
| Accepting raw HTML or component instances in config | breaks the escaped/URL-validated renderer guarantee and SSR serializability |
| Separate `@neetechs/angular-ui` package | a third package to version; a secondary entry point gives the same independence |
| Inheritance-based region classes (`BaseHeader` subclassed per app) | composition plus config overrides covers the requirements without fragile base classes |
