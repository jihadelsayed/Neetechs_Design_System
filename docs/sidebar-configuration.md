# Configurable sidebar

The configurable sidebar is one implementation for every Neetechs application
and for external developers. It builds on parts that already exist:

- the `nt-sidebar` stylesheet ([site chrome](site-chrome.md#workspace-sidebar));
- the `ntCreateSidebar` controller, which handles rail titles and the drawer
  (focus trap, Escape, outside click, scroll lock, focus return);
- the [navigation engine](navigation.md), which supplies menus, permissions,
  active state, groups and actions.

Hand-written `.nt-sidebar` markup and `ntCreateSidebar` keep working unchanged.

## Basic installation

```ts
import { ntMountSidebar, ntSidebarNavigationRegions } from '@neetechs/ui';
import { ntCreateNavigation } from '@neetechs/ui/navigation';
import '@neetechs/ui/styles.css';

const options = {
  branding: { name: 'Billing' },
  menus: [{ id: 'home', label: 'Home', route: '/', exact: true, icon: 'home' }],
};
const engine = ntCreateNavigation({ regions: ntSidebarNavigationRegions(options), currentPath: location.pathname });
ntMountSidebar(document.querySelector('#sidebar')!, engine, options);
```

For server rendering, use `ntCreateSidebarConfig(options, content)` and
`ntRenderSidebar(config)`. They produce the same markup the browser mounts.
Angular applications use `<neetechs-sidebar>` from `@neetechs/angular/sidebar`
(see that package's README).

## Configuration reference

Every field of `NtConfigurableSidebarOptions` is optional.

| Option | Default | Meaning |
| --- | --- | --- |
| `id` | `'nt-sidebar'` | DOM id prefix and preference key. Must be unique per page and application. |
| `enabled` | `true` | `false` renders nothing (`ntCreateSidebarConfig` returns `null`). |
| `variant` | `'standard'` | One of the variants listed below. |
| `position` | `'start'` | `'start'` or `'end'`. Logical edges: start is the right edge in RTL. |
| `collapsible` | per variant | Renders the collapse control. |
| `defaultCollapsed` | `false` | Starting rail state before a stored preference exists. |
| `rememberState` | `true` | Persist the collapse preference through the storage passed to the mount. |
| `width` / `collapsedWidth` | `--nt-sidebar-width` (16rem) / `--nt-sidebar-width-collapsed` | A plain length (`px`, `rem`, `em`, `ch`, `vw`, `%`) or a `var(--nt-…)` token. Anything else is ignored. |
| `menuMode` | `'append'` when `menus` is set | Engine composition mode for the main region: `default`, `append`, `prepend`, `replace`, `none`. |
| `menus`, `topMenus`, `bottomMenus` | none | Engine menu inputs for the main, top (workspace) and bottom regions. |
| `branding` | none | `{ name, subtitle, logo, homeRoute }`. Without a logo, the first letter of the name is shown. |
| `search` | none | `{ label, action, shortcut }`. The action is reported to the host; the sidebar never runs code from configuration. |
| `features` | all on | `branding`, `workspaceSwitcher`, `search`, `collapseButton`, `tooltips`. |
| `regions` | per variant | Turns `brand`, `top`, `search`, `navigation`, `bottom` and `footer` on or off individually. |
| `labels` | English | `navigation`, `collapse`, `expand`, `close`, `newTab`. Localized applications pass their own. |
| `direction` | inherited | `'ltr'` or `'rtl'` on the frame. |
| `offcanvasBelow` | `'lg'` (64rem) | Below this bound the sidebar becomes a drawer. `null` never makes it a drawer. |
| `autoCollapseBelow` | none | Below this bound a collapsible sidebar shows the rail without storing a preference. The collapse control then expands it temporarily. |
| `closeOnNavigate` | `true` | Close the drawer after a navigation. |
| `iconMode` | `'auto'` | `'auto'` shows the icons entries have and keeps labels aligned; a list without icons is text only. `'all'` gives entries without an icon a letter tile. `'none'` is a text-only sidebar. The rail always shows an icon or a letter. |
| `density` | `'comfortable'` | `'compact'`, `'comfortable'` or `'spacious'` entry height. |
| `railGroups` | `'flyout'` | In the rail, a group opens a submenu beside it. `'inline'` lists every nested icon in the rail instead. |
| `accordion` | `false` | Opening a group closes its siblings. |
| `filter` | none | `{ label, emptyLabel }` adds a field that narrows the menu as you type. |
| `footnote` | none | One quiet line at the bottom, such as the version. |
| `resizable`, `minWidth`, `maxWidth` | `false`, 200, 400 | Drag or arrow keys change the width; stored with the collapse preference. |

An entry's `badge` can be a count or, with `dot: true`, a status dot. A dot always needs a `label`, which is read aloud.

`ntMountSidebar(host, engine, options, mount)` also takes mount options:

- `regions`: engine region names. The default is `NT_SIDEBAR_REGIONS`. Give each sidebar on a page its own names.
- `menuToggle`: the external button that opens the drawer, such as the header's menu button.
- `storage`: a preference store. The appearance adapters fit (`ntGetLocalAppearanceStorage()`, `ntCreateMemoryAppearanceStorage()`). Without one, preferences live only in memory.
- `outlets`: slot regions filled by framework content. Their nodes are kept across re-renders.
- `onAction`, `onNavigate`, `onStateChange`, `onRender`: host hooks.

The returned `NtSidebarMount` has these members:

- `setCollapsed`, `toggleCollapsed`, `open`, `close` and `toggle`;
- `update(options)`, which applies new runtime options;
- `state`, which supports `get()` and `subscribe()`;
- `destroy()`.

## Variants

All variants share one renderer, one controller and one stylesheet. Each
variant is a preset (`NT_SIDEBAR_VARIANTS`) that sets default regions,
collapse behavior and the modifier class `nt-sidebar-frame--<variant>`.

| Variant | Behavior |
| --- | --- |
| `standard` | Full width, no collapse control. Becomes a drawer below 64rem. |
| `collapsible` | Collapse control between the full sidebar and the icon rail. |
| `compact` | Collapsible, with tighter item spacing (`nt-sidebar--compact`). |
| `icons` | Always the icon rail. Labels stay available to assistive technology, and tooltips show them. |
| `rail` | Minimal icon rail: brand, navigation and bottom regions only. |
| `fixed` | `position: fixed` against the viewport edge. |
| `floating` | Inset panel (`nt-sidebar--floating`). |
| `drawer` | A drawer at every width. |
| `custom` | Every region available. Start here for fully custom compositions. |

`position: 'end'` combines with every variant. The standalone sidebar sticks to
the viewport. Inside `.nt-app-shell__sidebar`, the shell grid owns width and
placement.

## Menus

Menus come from the navigation engine, so everything it supports reaches the
sidebar with no extra code:

- multi-level groups (nested groups indent);
- sections with headings, and dividers;
- icons, and badges with accessible labels;
- routes through the engine router, and external links (`target: '_blank'` adds a spoken "opens in a new tab");
- registered actions;
- the active item (`aria-current="page"`) and its parent trail;
- permission and feature conditions, and disabled and hidden entries;
- tooltips;
- runtime updates (`setBadge`, `addItem`, `setHidden` and others), which re-render the sidebar.

Menu visibility is presentation only. The backend still authorizes every request.

Groups are engine state. A click, Enter or Space toggles a group, and so do
the arrow keys: the inline-end arrow expands a group and the inline-start
arrow collapses it. Up and Down move between visible entries; Home and End
jump to the first and last.

## Custom component slots

Pass `outlets` to keep a slot host in a region. `append` keeps the default
content and adds the slot after it; `replace` renders only the slot. Slot
nodes move into `[data-nt-sidebar-slot="<region>"]` and survive every
re-render.

```ts
ntMountSidebar(host, engine, options, {
  outlets: { top: 'replace', footer: 'append' },
  onRender: (frame) => frame.querySelector('[data-nt-sidebar-slot="footer"]')?.append(accountSummary),
});
```

## State

`ntCreateSidebarState` holds one instance's UI state:

- `collapsed`, the user's preference;
- `autoCollapsed`, set by the viewport;
- `peek`, a temporary expansion;
- `open`, whether the drawer is open;
- `rail`, the effective rail state.

Only the collapse preference is stored, under `nt-sidebar:<id>:collapsed`.
Nothing is shared between sidebars or applications. To keep an application
shell in sync, pass `onStateChange` or subscribe to `mount.state`.

## Responsive behavior

- **Desktop:**
  - The navigation region scrolls independently while the brand, bottom and footer regions stay in place.
  - Width is configurable, and the collapse animates (disabled under reduced motion).
  - The rail gives every entry a tooltip.
- **Tablet:** the full sidebar shows down to 64rem. `autoCollapseBelow: 'xl'` shows the rail below 80rem without changing the stored preference.
- **Mobile:** below `offcanvasBelow`, the sidebar becomes a drawer with these behaviors:
  - a backdrop;
  - a dialog role and name;
  - a focus trap;
  - Escape and outside click close it;
  - focus returns to the menu button;
  - body scroll is locked;
  - it closes automatically after navigation.

  The drawer slides in from its own edge, in both LTR and RTL.

## Accessibility

- The sidebar renders as a `nav` landmark with a configurable name.
- Groups use the disclosure pattern (`aria-expanded`, `aria-controls`). Entries in closed groups are `inert`.
- The collapse control reports its state through `aria-expanded`.
- Rail labels are visually hidden but remain the accessible name.
- Badges carry screen-reader text.
- Focus rings, forced-colors underlines for the active trail, and reduced-motion blocks are included.
- All placements use logical properties, so RTL needs no extra configuration.

## Examples

All examples use demonstration menus, not product data.

### 1. Minimal sidebar

```ts
const options = { menus: [{ id: 'home', label: 'Home', route: '/', icon: 'home' }] };
```

### 2. Standard dashboard sidebar

```ts
const options = {
  variant: 'collapsible',
  branding: { name: 'Billing', subtitle: 'Neetechs' },
  search: { label: 'Search', action: 'open-search', shortcut: 'Ctrl K' },
  menus: [
    { id: 'overview', label: 'Overview', route: '/', exact: true, icon: 'home' },
    { id: 'invoices', label: 'Invoices', route: '/invoices', icon: 'file', badge: { value: 3, label: '3 overdue' } },
  ],
  bottomMenus: [{ id: 'help', label: 'Help', href: 'https://help.example.test', target: '_blank' }],
};
```

### 3. Multi-level enterprise navigation

```ts
const options = {
  variant: 'compact',
  menus: [
    { id: 'org', label: 'Organization', icon: 'folder', children: [
      { id: 'teams', label: 'Teams', route: '/org/teams' },
      { id: 'policies', label: 'Policies', children: [
        { id: 'access', label: 'Access', route: '/org/policies/access', permissions: ['org.admin'] },
      ] },
    ] },
    { kind: 'divider', id: 'd1' },
    { kind: 'section', id: 'reports', label: 'Reports', children: [{ id: 'usage', label: 'Usage', route: '/reports/usage' }] },
  ],
};
```

### 4. Collapsed icon-only sidebar

```ts
const options = { variant: 'icons', menus };
// or a collapsible sidebar that starts collapsed:
const collapsible = { variant: 'collapsible', defaultCollapsed: true, menus };
```

### 5. Mobile drawer

```ts
ntMountSidebar(host, engine, { variant: 'drawer', menus }, { menuToggle: document.querySelector('#menu-button') });
```

### 6. Sidebar with custom components

```ts
ntMountSidebar(host, engine, { variant: 'custom', topMenus: [] }, {
  outlets: { top: 'replace', footer: 'append' },
  onRender: (frame) => frame.querySelector('[data-nt-sidebar-slot="top"]')?.replaceChildren(workspacePicker),
});
```

### 7. Fully customized sidebar

```ts
const options = {
  id: 'studio-nav',
  variant: 'floating',
  position: 'end',
  width: '18rem',
  collapsedWidth: '4.5rem',
  rememberState: false,
  features: { search: false, tooltips: true },
  regions: { top: false },
  labels: { navigation: 'Studio', collapse: 'Hide panel', expand: 'Show panel', close: 'Close', newTab: 'new tab' },
  offcanvasBelow: 'md',
  menus,
};
```

## Migration from hand-written sidebars

Existing `.nt-sidebar` markup with `ntCreateSidebar` needs no change. To move a
sidebar onto the configurable version:

1. Move its links into engine menu items.
2. Replace the markup with a host element.
3. Call `ntMountSidebar`.
4. Pass the header's menu button as `menuToggle`.
5. Pass the appearance storage so the collapse preference persists.
