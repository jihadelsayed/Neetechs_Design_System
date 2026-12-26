# Glass and motion

Opt-in premium surfaces for Neetechs workspaces: a glass sidebar that morphs
between a full panel and an icon rail, a selected item that connects to the
content panel with curved corners, reusable glass material, a sliding
selection indicator, and consistent enter/exit motion. Nothing here changes
an application that does not add the classes below.

Live fixture: `tests/pages/glass.html` (run `npm run build`, then
`node scripts/serve-test-gallery.mjs` and open
`http://127.0.0.1:4173/tests/pages/glass.html`). It toggles light theme, high
contrast, RTL, and reduced motion.

## Enable it in an application

1. Keep importing the full stylesheet (`@neetechs/ui/styles.css`) or add the
   pieces you use: `shell/app-shell.css`, `shell/sidebar.css`,
   `utilities/glass.css`, `components/dock.css`, `components/fab.css`.
2. Add the modifiers to the existing shell markup:
   `nt-app-shell--glass` on `.nt-app-shell` and
   `nt-sidebar--glass nt-sidebar--cutout` on `.nt-sidebar`. Optional:
   `nt-app-shell--dock-tablet` keeps the sidebar docked on tablets, and
   `nt-app-shell--connected` joins the content to one solid panel.
3. Keep `ntCreateSidebar` as it is; it already owns collapse state, titles,
   groups, and the mobile off-canvas panel. It detects
   `nt-app-shell--dock-tablet` and moves its off-canvas query to the phone
   bound by itself.
4. Keep setting `aria-current="page"` on the current item from your router.
   The CSS animates the connection; no JavaScript is involved.

```html
<div class="nt-app-shell nt-app-shell--glass nt-app-shell--dock-tablet nt-app-shell--offcanvas" id="shell">
  <aside class="nt-app-shell__sidebar" id="workspace-sidebar" aria-label="Workspace">
    <nav class="nt-sidebar nt-sidebar--glass nt-sidebar--cutout" aria-label="Workspace navigation">
      <div class="nt-sidebar__brand">
        <span class="nt-sidebar__logo" aria-hidden="true">N</span>
        <span class="nt-sidebar__brand-text">Neetechs</span>
        <button class="nt-icon-button nt-icon-button--ghost nt-sidebar__brand-action" type="button" data-nt-sidebar-close aria-label="Close navigation"></button>
      </div>
      <div class="nt-sidebar__search">
        <label class="nt-search-bar__control">
          <svg class="nt-search-bar__icon" aria-hidden="true"></svg>
          <input class="nt-search-bar__input" type="search" placeholder="Search" aria-label="Search workspace">
          <kbd class="nt-search-bar__kbd">⌘K</kbd>
        </label>
      </div>
      <div class="nt-sidebar__nav">
        <div class="nt-sidebar__section">
          <span class="nt-sidebar__section-label">Workspace</span>
          <a class="nt-sidebar__item" href="/overview" aria-current="page">
            <svg class="nt-sidebar__item-icon" aria-hidden="true"></svg>
            <span class="nt-sidebar__item-label">Overview</span>
          </a>
          <a class="nt-sidebar__item" href="/inbox">
            <svg class="nt-sidebar__item-icon" aria-hidden="true"></svg>
            <span class="nt-sidebar__item-label">Inbox</span>
            <span class="nt-badge nt-badge--primary nt-sidebar__item-badge">4</span>
          </a>
        </div>
      </div>
      <div class="nt-sidebar__footer">
        <div class="nt-sidebar__account">
          <span class="nt-avatar nt-avatar--brand nt-sidebar__account-avatar" aria-hidden="true">N</span>
          <span class="nt-sidebar__account-text">
            <span class="nt-sidebar__account-name">Neetechs Team</span>
            <span class="nt-sidebar__account-meta">Pro plan</span>
          </span>
          <button class="nt-icon-button nt-icon-button--ghost nt-sidebar__account-action" type="button" aria-label="Account options"></button>
        </div>
      </div>
    </nav>
  </aside>
  <div class="nt-app-shell__overlay" id="shell-backdrop" hidden></div>
  <div class="nt-app-shell__main">
    <header class="nt-app-shell__header nt-header">
      <button class="nt-icon-button nt-icon-button--ghost nt-app-shell__collapse-toggle" type="button" id="collapse-toggle" aria-label="Collapse sidebar"></button>
      <button class="nt-icon-button nt-icon-button--ghost nt-app-shell__menu-toggle" type="button" id="menu-toggle" aria-label="Open navigation"></button>
    </header>
    <main class="nt-app-shell__content nt-content-frame"></main>
  </div>
</div>
```

```js
import { ntCreateSidebar } from '@neetechs/ui/behaviors';

ntCreateSidebar({
  shell: document.querySelector('#shell'),
  sidebar: document.querySelector('#workspace-sidebar'),
  collapseToggle: document.querySelector('#collapse-toggle'),
  menuToggle: document.querySelector('#menu-toggle'),
  backdrop: document.querySelector('#shell-backdrop'),
  storageKey: 'workspace-sidebar-collapsed',
});
```

Angular and React apps render the same markup from their templates and call
the controller after the view mounts (and `destroy()` on teardown). Every
behavior is SSR-safe to import; the CSS is complete before hydration.

## Glass sidebar

| Class | Effect |
|---|---|
| `.nt-sidebar--glass` | Frosted material, highlight, glass border, glass item pills, and the smooth rail morph. |
| `.nt-sidebar--cutout` | The current item becomes a light tab that runs into the sidebar's inline-end edge with concave corners above and below. Pair with `--glass`. |
| `.nt-sidebar__search` | Optional search slot between brand and nav (search bar anatomy: icon, input, `kbd` hint). Hidden (and out of tab order) in the rail. |
| `.nt-sidebar__brand-action` | Control at the end of the brand row, such as the off-canvas close button. |
| `.nt-sidebar__account` (`__account-avatar`, `__account-text`, `__account-name`, `__account-meta`, `__account-action`) | Footer account summary; the rail keeps only the avatar. |

**Rail morph.** Icons keep one inline-start inset in both states, computed so
they sit centered in the collapsed rail; collapsing never moves an icon.
Labels, badges, and group text fade and slide out quickly when collapsing and
fade in after the width starts to grow when expanding. Section labels and
group triggers keep their height and show a divider in the rail, so items do
not jump vertically. Group triggers and the search slot leave the tab order
(`visibility`) once hidden; item labels stay in the accessibility tree and
the controller adds a `title` to each item.

**Connection.** The tab body (`::before`) and both corners (`::after`) are
painted in the nav gutter, so selecting another item changes no layout: the
old tab slides back toward the edge while the new one slides out of it. The
fill is `--nt-sidebar-cutout-surface` and the text `--nt-sidebar-cutout-fg`
(defaults: the selected-on-glass roles `--nt-glass-selected-bg` and
`--nt-glass-selected-fg`). `.nt-app-shell--connected` sets them to the
content panel's surface so the tab joins the panel. Set them on any ancestor
if the adjoining surface is different:

```css
.billing-workspace {
  --nt-sidebar-cutout-surface: var(--nt-bg-surface);
}
```

In the rail, the floating tab settles into a centered tile and badges pin to
the icon's top corner; a connected rail keeps the tab. The connection works
in LTR and RTL (one gradient mirrored through `--nt-sidebar-cutout-x`) and
keeps the standard focus ring. High contrast keeps the connection and
outlines it; forced colors fall back to a `Highlight` item. The open
off-canvas panel shows a plain selected pill, without blur, and always opens
in full: the rail preference is kept but not applied off-canvas.

## Glass shell

| Class | Effect |
|---|---|
| `.nt-app-shell--glass` | Ambient frame behind the shell, floating glass sidebar, a strong-glass sticky header, and content on the frame (cards, tables, and forms keep their solid surfaces). Docked layouts only. |
| `.nt-app-shell--connected` | Puts the content on one solid panel joined to the sidebar, with a single frame shadow. Pair with `.nt-sidebar--cutout`. |
| `.nt-app-shell--dock-tablet` | Keeps the sidebar docked (full or rail) down to 40rem instead of going off-canvas below 64rem. |

Collapse animates `grid-template-columns` over `--nt-duration-layout` (300ms) with
`--nt-ease-glide`. The frosted layer is a pseudo-element of the sidebar, so
the sidebar does not become the containing block of `position: fixed` menus
in its footer.

## Glass material

Theme roles (defined in the dark, light, and high-contrast themes):
`--nt-glass-bg`, `--nt-glass-bg-strong`, `--nt-glass-border`,
`--nt-glass-highlight`, `--nt-glass-item-bg`, `--nt-glass-item-hover`,
`--nt-glass-selected-bg`, `--nt-glass-selected-fg`,
`--nt-glass-ambient-start`, `--nt-glass-ambient-end`, `--nt-glass-backdrop`.
Optical tokens: `--nt-glass-blur`, `--nt-glass-blur-strong`,
`--nt-glass-saturate`.

| Class | Use |
|---|---|
| `.nt-glass` (+ `--strong`, `--floating`, `--interactive`) | Any container: toolbars, inspectors, hero tiles. |
| `.nt-glass-backdrop` | Ambient gradient background that gives glass something to refract. |
| `.nt-card--glass`, `.nt-panel--glass` | Glass variants of the existing card and panel. |
| `.nt-command-palette--glass` | Strong glass palette over the dimmed workspace. |
| `.nt-card--lift` | Softer, slower hover lift for dashboard and showcase tiles. |

```html
<section class="nt-glass-backdrop nt-glass--floating nt-card--padded">
  <article class="nt-card nt-card--glass nt-card--lift nt-card--padded">Summary</article>
  <a class="nt-glass nt-glass--floating nt-glass--interactive nt-card--padded" href="/reports">Reports</a>
</section>
```

Use glass for navigation and floating chrome. Keep forms, tables, data grids,
and dialogs on their solid surfaces. Every glass role turns solid with zero
blur under `data-nt-contrast="high"`, the high-contrast theme,
`prefers-contrast: more`, `prefers-reduced-transparency: reduce`, and forced
colors; browsers without `backdrop-filter` use the strong tint.

## Sliding selection indicator

`ntCreateSelectionIndicator` measures the selected item and writes its
geometry to the container (`--nt-indicator-x/-y/-width/-height`,
`data-nt-indicator="placed|ready"`); the component draws and animates one
indicator in CSS. Until it runs, the static per-item indicator remains.

```html
<div class="nt-tabs nt-tabs--sliding" id="report-tabs">
  <div class="nt-tabs__list" aria-label="Report period">
    <button class="nt-tabs__trigger" type="button" aria-selected="true">Today</button>
    <button class="nt-tabs__trigger" type="button">This week</button>
  </div>
  <div class="nt-tabs__panel">Today</div>
  <div class="nt-tabs__panel" hidden>This week</div>
</div>
```

```js
import { ntCreateSelectionIndicator, ntCreateTabs } from '@neetechs/ui/behaviors';

const root = document.querySelector('#report-tabs');
ntCreateTabs({ root });
ntCreateSelectionIndicator({ container: root.querySelector('.nt-tabs__list') });
```

Supported: `.nt-tabs--sliding` (underline, `--boxed`, `--pills`,
`--vertical`) and `.nt-segmented-control--sliding` (default, `--accent`,
`--ghost`, `--sm`). The helper re-measures on selection attributes, radio
`change`, resize, font load, and `dir` changes; call `update()` after
re-rendering items and `destroy()` on teardown.

## Dock

`.nt-dock` is a compact glass bar of icon destinations or quick actions.
Labels are the accessible names and show as tooltips on hover and keyboard
focus; `.nt-dock--labels` shows them permanently.

```html
<nav class="nt-dock nt-dock--floating" aria-label="Quick navigation">
  <a class="nt-dock__item" href="/home" aria-current="page">
    <svg class="nt-dock__icon" aria-hidden="true"></svg>
    <span class="nt-dock__label">Home</span>
  </a>
  <span class="nt-dock__separator" aria-hidden="true"></span>
  <button class="nt-dock__item" type="button">
    <svg class="nt-dock__icon" aria-hidden="true"></svg>
    <span class="nt-dock__label">Search</span>
    <span class="nt-badge nt-badge--info nt-dock__badge">2</span>
  </button>
</nav>
```

Modifiers: `--floating` (fixed, bottom center, safe-area aware), `--vertical`,
`--labels`, `--sm`, `--lg`. The current item has a surface and a dot (a
non-color cue). Magnification only runs on precise pointers.

## Floating action menu

`.nt-fab` is one primary trigger that fans out related actions. It reuses the
menu behavior, so it gets menu roles, arrow keys, Escape, outside click, and
focus return without new JavaScript.

```html
<div class="nt-fab nt-fab--floating">
  <button class="nt-fab__trigger" type="button" id="create-trigger" aria-label="Create">
    <svg class="nt-fab__trigger-icon" aria-hidden="true"></svg>
  </button>
  <div class="nt-fab__actions" id="create-actions" hidden>
    <button class="nt-fab__action" type="button">
      <span class="nt-fab__action-label">New invoice</span>
      <span class="nt-fab__action-icon"><svg aria-hidden="true"></svg></span>
    </button>
  </div>
</div>
```

```js
import { ntCreateMenuPopover } from '@neetechs/ui/behaviors';

ntCreateMenuPopover({
  trigger: document.querySelector('#create-trigger'),
  content: document.querySelector('#create-actions'),
  itemSelector: '.nt-fab__action',
});
```

Modifiers: `--floating`, `--secondary`, `--extended` (trigger with a visible
text label), `--sm`, `--lg`. Actions enter one after another
(`--nt-motion-stagger`), nearest first.

## Motion system

| Token | Value | Use |
|---|---|---|
| `--nt-duration-layout` | 300ms | Rail-to-panel, drawers, other surfaces that change size or slide in. |
| `--nt-ease-glide` | `cubic-bezier(0.32, 0.72, 0, 1)` | Soft deceleration for layout and sliding indicators. |
| `--nt-ease-spring` | `cubic-bezier(0.34, 1.3, 0.64, 1)` | Small overshoot for entrances and pops (toasts, dock, FAB); never for layout. |
| `--nt-motion-stagger` | 24ms | Delay between sibling entrances. |
| `--nt-transition-selection` | — | Selection that moves between siblings. |

Overlays now share one rhythm: entrances use `--nt-ease-enter`, exits use
`--nt-ease-exit`, drawers slide in over `--nt-duration-layout` with
`--nt-ease-glide`, and toasts enter with `--nt-ease-spring`. Dialogs,
drawers, dropdowns, tooltips, popovers, the command palette, and the FAB keep
`display` for the exit duration (`transition-behavior: allow-discrete`) so
their closing keyframes actually play; browsers without support close
instantly as before.

`data-nt-motion="reduced"` and `prefers-reduced-motion: reduce` collapse every
duration above (including `--nt-duration-layout` and `--nt-motion-stagger`),
and each component also disables its own transitions under the media query.

## Planned premium micro-interactions (2026-12-26)

**Status:** approved for future implementation; this section is a roadmap, not a claim that all effects are shipped. The existing motion system above is the foundation. Extend existing components and controllers before introducing new ones.

| Interaction | Behavior and intended use | Priority |
|---|---|---|
| Toggle squash | Brief elastic compression of the switch thumb on activation; checked state updates immediately. Settings and preferences. | High |
| Hold to confirm | Visible hold progress, cancellation on release before threshold, and an equivalent accessible confirmation action. Destructive or sensitive actions only; never replaces authorization. | High |
| Magnetic button | Small, bounded visual attraction toward a fine pointer; hit target stays stationary. Optional showcase or prominent non-critical actions. | Low |
| Tab pill glide | Shared selected indicator glides between tabs or segmented options. Extend the existing `ntCreateSelectionIndicator` and sliding variants; do not duplicate them. | High |
| Skeleton handoff | Transition from correctly sized placeholder to actual content without layout jumps or focus loss; handle error, empty, and offline outcomes. | Very high |
| Button to progress | Morph the button's visual contents into actual determinate progress or an indeterminate pending state; preserve its accessible name, footprint, focus and duplicate-submit protection. Extend `ntCreateAsyncAction`; success only after confirmed completion, with error/retry recovery. | Very high |
| Origin-aware menu | Animate from the trigger or actual placement after collision handling, respecting RTL, viewport edges, focus return, Escape and dismissal. Extend existing overlay controllers. | High |
| Search expand | Expand a compact search control into a usable input with predictable focus, Escape and keyboard access; prevent layout shifts that hide essential controls. | High |
| Velocity tilt | Bounded decorative tilt based on pointer or gesture velocity; settle to neutral on exit/cancel. Opt-in, non-critical surfaces only. | Low |
| Liquid heart | Brief fluid morph/pop for favorite or reaction state; preserve toggle semantics and reconcile failures. Optional, only where a favorite/reaction feature exists. | Low |

### Shared architecture and quality contract

- Library-first: implement reusable tokens, CSS animations, state/behavior helpers and fixtures in `Neetechs_Design_System`. Use existing `@neetechs/ui` CSS and TypeScript architecture for web consumers (including Angular SSR); expose corresponding native motion contracts through the existing Qt/QML and Python/PySide6 distribution paths. Do not create per-product copies or a new package unless justified by the existing architecture.
- Reuse the existing duration, easing, stagger and selection tokens. Extend centrally where needed for spring-like feedback, shared-element transitions, gestures, morphing and coordinated page/window transitions. Keep platform implementations idiomatic; behavioral consistency matters more than identical physics.
- Motion must communicate state or spatial relationships. No mandatory decorative motion, artificial loading delays, blocked input during animation, or repeated effects on dense forms/tables. Prefer compositor-friendly transform/opacity; bound effects and stop work when hidden or idle. Measure performance on low-end devices; avoid permanent animation loops.
- Honor `prefers-reduced-motion`, `data-nt-motion="reduced"`, and equivalent native settings. Remove nonessential movement while retaining immediate state cues. Support keyboard, touch, fine pointers, screen readers, high contrast, light/dark themes and RTL; no hover-only actions. Keep SSR imports safe and clean up listeners, timers and animation frames.
- Animation is presentation, not business logic. Never infer completed submissions, payments, unlocks or authorization from an animation. Preserve existing security and confirmation contracts.

### Implementation sequence and adoption

1. Audit existing components, tokens and native equivalents; retain working implementations and resolve only gaps (including the existing sliding-indicator RTL limitation where applicable).
2. Prioritize skeleton handoff and button-to-progress, then toggle feedback, accessible hold confirmation, tab glide, origin-aware menus and search expansion.
3. Add magnetic buttons, velocity tilt and liquid heart as optional effects, not global defaults.
4. Build interactive gallery examples and focused tests for keyboard/touch, reduced motion, RTL, rapid reversal/cancellation, pending/error recovery, focus and cleanup; run existing accessibility, browser and architecture checks plus native smoke tests for supported consumers.
5. Release versioned libraries using existing distribution channels and adopt selectively: Apply (autofill/submission status), Vault (unlock/confirmation presentation), Billing (invoice/payment status), then other consumers including OS/Environment (navigation and system controls) when scheduled. This roadmap does not override current product release priorities.

## Limitations

- Rail tooltips are the native `title` attribute set by `ntCreateSidebar`;
  a styled rail tooltip would need overflow-escaping positioning.
- The glass shell animates `grid-template-columns`, which re-lays out the
  content column during the 300ms collapse. Very heavy pages may prefer
  `data-nt-motion="reduced"`.
- The sliding indicator measures with `offsetLeft`. In a horizontally
  scrolling RTL tab list (`.nt-tabs--scrollable` with `dir="rtl"`) browsers
  report offsets from the scroll origin, so the indicator can be misplaced;
  leave `--sliding` off for those lists.
