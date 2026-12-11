# Navigation engine

`@neetechs/ui/navigation` is one menu model for every navigation region of a
Neetechs application: header, sidebar, footer, breadcrumbs and context menus.
It is framework-free and server-renderable. The Angular adapter lives in
`@neetechs/angular/navigation` (see that package's README).

Menu visibility is a presentation concern only. Hiding an entry never
protects anything; the backend authorizes every request.

## Architecture

Each concern is a small module with one job:

| Module | Responsibility |
| --- | --- |
| `types` | Input types (what applications write) and normalized node types (a strict union on `kind`). |
| `validation`, `url` | Field checks, id/icon/action patterns, route and URL safety. |
| `normalize` | Turns input into nodes: infers `kind`, enforces max depth, rejects duplicate ids, circular references and conflicting destinations. Invalid entries are dropped and reported as issues; nothing throws. |
| `compose` | Applies the region's `menuMode` to defaults and custom menus. |
| `matching` | Finds the active entry for the current path and the trail of its parents. |
| `visibility` | Evaluates `visibleWhen` rules against the context. Fails closed. |
| `registry`, `icons` | Per-engine registries for actions, conditions and icons. No globals. |
| `engine` | `ntCreateNavigation`: state, runtime updates, activation, subscriptions and events. |
| `render`, `keyboard`, `mount` | HTML renderers (string output, so they work on the server), roving keyboard handling and DOM mounting. |
| `header-adapter` | Converts to and from the existing unified header's navigation shape. |

Data flows one way: config, then normalize, compose, filter by visibility,
match the route, then views. Renderers only read views.

## Configuration reference

```ts
import { ntCreateNavigation } from '@neetechs/ui/navigation';

const nav = ntCreateNavigation(
  {
    regions: {
      header: { defaults: headerDefaults, menuMode: 'append', menus: customHeaderMenus },
      sidebar: { defaults: sidebarMenus, maxDepth: 3 },
      footer: { defaults: footerLinks },
    },
    maxDepth: 4,
    currentPath: '/projects',
    context: { authenticated: true, permissions: ['projects.read'] },
  },
  {
    actions: { logout: () => auth.logout() },
    conditions: { beta: (context) => context.flags.includes('beta') },
    translate: (key) => messages[key],
    router: { navigate: (route) => appRouter.go(route) },
  },
);
```

An item is one of these kinds. `kind` is optional and inferred from the
fields present; if it is given it must agree with them.

| Kind | Required fields | Notes |
| --- | --- | --- |
| `route` | `route` (starts with `/`) | Internal page. `exact: true` matches only that path. `match` lists extra paths that make it active. |
| `link` | `href` | `http`, `https`, `mailto`, `tel` or relative. Any other scheme is rejected. `target: '_blank'` adds `rel="noopener noreferrer"`. |
| `action` | `action` (registered name) | Runs an application callback. |
| `group` | `children` | Expandable submenu. `expanded` sets the initial state. |
| `section` | `children` | Labelled, always-open block with a heading. |
| `divider` | none | Separator. Leading, trailing and repeated dividers are removed. |

Common fields: `id` (unique per region), `label` or `labelKey` (translation
key; the label is the fallback), `icon`, `badge` (`{ value, tone, label, max }`),
`tooltip`, `description`, `disabled`, `hidden`, `danger`, `classNames`
(extension classes; the `nt-` prefix is reserved) and `visibleWhen`.

### Nested example

```ts
const sidebarMenus = [
  {
    id: 'projects',
    label: 'Projects',
    icon: 'folder',
    children: [
      { id: 'all-projects', label: 'All Projects', route: '/projects' },
      {
        id: 'settings',
        label: 'Settings',
        children: [
          { id: 'general', label: 'General', route: '/projects/settings/general' },
          { id: 'permissions', label: 'Permissions', route: '/projects/settings/permissions' },
        ],
      },
    ],
  },
];
```

At `/projects/settings/general`, `general` is active, and `projects` and
`settings` are in the active trail and expanded.

## Composition modes

Every region takes `menuMode`, applied centrally by `ntComposeNavigation`:

| Mode | Result |
| --- | --- |
| `default` | Defaults only (custom menus ignored). |
| `append` | Defaults, then custom menus. |
| `prepend` | Custom menus, then defaults. |
| `replace` | Custom menus only. |
| `none` | Nothing; the region renders empty. |

In `append` and `prepend`, a custom entry cannot reuse a default entry's id.
It is dropped with a `duplicate-id` issue.

## Dynamic navigation

```ts
nav.addItem('sidebar', { id: 'reports', label: 'Reports', route: '/reports' }, { after: 'projects' });
nav.updateItem('sidebar', 'reports', { label: 'Insights', icon: 'chart' });
nav.setBadge('sidebar', 'inbox', { value: 12, label: '12 unread' });
nav.setDisabled('sidebar', 'billing', true);
nav.setHidden('footer', 'status', true);
nav.removeItem('sidebar', 'reports');
nav.setContext({ authenticated: true, permissions: ['projects.admin'] });
nav.setRoute('/projects/settings/permissions');

const stop = nav.subscribe('sidebar', (view) => render(view));
```

Every update is validated and returns issues instead of throwing. A
subscriber is called only when its region's resolved view actually changed,
so a badge update in the sidebar does not re-render the footer.

## Custom actions

Remote or stored configurations name an action; they never contain code.
Only callbacks registered by the application can run:

```ts
nav.actions.register('open-feedback', (activation) => feedback.open(activation.id));
```

An entry whose action is not registered does nothing when activated and is
reported as an issue. Activating an action does not mean the underlying
operation succeeded; the callback owns its own confirmation and result
messages.

## Icons and templates

Built-in icons: `home`, `dashboard`, `folder`, `file`, `users`, `account`,
`settings`, `chart`, `calendar`, `billing`, `search`, `notifications`, `help`,
`tools`, `workspace`, `apps`, `logout`, `plus`, `external`, `chevron`,
`chevron-down`, `more`.

`nav.icons.registerIcon(name, markup)` adds SVG shape markup (`path`,
`circle`, `rect`, `line`, `polyline`, `polygon`, `g`, `ellipse`). Scripts,
event attributes, `style` and `url(...)` are rejected.

Renderers accept `itemContent(view, parts)` to replace an item's inner
content. `parts` holds the escaped default pieces (icon, label, badge), so a
template can rearrange them without building HTML from untrusted text.

## Permission visibility

```ts
{ id: 'admin', label: 'Admin', route: '/admin', visibleWhen: { authenticated: true, roles: ['owner'] } }
```

`visibleWhen` supports `authenticated`, `permissions` (all required),
`anyPermissions`, `roles`, `flags` and `conditions` (registered names). An
unknown condition or invalid rule hides the entry. The context comes from the
application's existing auth state through `setContext`; the engine has no
authentication logic of its own.

## Independent usage

The pieces work without the engine:

```ts
import { ntNormalizeNavigation, ntMatchNavigation, ntRenderNavTree } from '@neetechs/ui/navigation';
```

Or mount a region in the browser:

```ts
import { ntMountNavigation, ntMountNavContextMenu } from '@neetechs/ui/navigation';

ntMountNavigation(document.querySelector('#sidebar'), nav, 'sidebar', { label: 'Workspace' });
ntMountNavigation(document.querySelector('#rail'), nav, 'sidebar', { label: 'Workspace', presentation: 'icons' });
ntMountNavigation(document.querySelector('#footer-links'), nav, 'footer', { label: 'Footer', presentation: 'horizontal' });
ntMountNavigation(document.querySelector('#header-nav'), nav, 'header', { label: 'Primary', presentation: 'bar' });
ntMountNavigation(document.querySelector('#crumbs'), nav, 'sidebar', { label: 'Breadcrumb', presentation: 'breadcrumb' });
ntMountNavContextMenu(document.querySelector('#project-card'), nav, 'project-actions', { label: 'Project actions' });
```

Presentations: `tree` (sidebar), `icons` (rail), `horizontal` (footer),
`bar` (header with disclosure panels) and `breadcrumb`. Densities:
`compact`, `comfortable`, `spacious`.

## Angular routing

`provideNeetechsNavigation` in `@neetechs/angular/navigation` connects the
engine to the Angular Router. `NavigationEnd` updates the active entry, and
route activations call `Router.navigateByUrl`. Modified clicks (Ctrl, Cmd,
Shift, middle button) keep normal browser behaviour.

## Accessibility

- Every region is a `nav` landmark with an accessible name.
- Groups are buttons with `aria-expanded` and `aria-controls`. The active page has `aria-current="page"`.
- Keyboard:
  - Up and Down move between entries; Home and End jump to the first and last.
  - The inline-end arrow expands a group or enters it. The inline-start arrow collapses it or moves to the parent. Left and Right swap in RTL.
  - Enter and Space activate. In menus, Escape closes and returns focus to the opener.
- Focus survives re-renders.
- The context menu opens with right click, Shift+F10 or the ContextMenu key.
- Nothing is hover-only.
- Badges announce their full value: "120 unread", not "99+".
- External and new-tab links announce themselves.
- Icon rails keep text labels for screen readers and tooltips.
- Targets meet the minimum target-size token.
- Reduced motion turns off transitions, and forced colors use system colors.

## Header, sidebar and footer examples

```ts
const nav = ntCreateNavigation({
  regions: {
    header: { defaults: [{ id: 'home', label: 'Home', route: '/', exact: true }], menuMode: 'append', menus: appHeaderMenus },
    sidebar: { defaults: sidebarMenus },
    footer: {
      defaults: [
        { id: 'privacy', label: 'Privacy', route: '/privacy' },
        { id: 'status', label: 'Status', href: 'https://status.example.com', target: '_blank' },
      ],
    },
  },
});
```

The full header, sidebar, footer and application shell components are built
on this engine in later phases.

## Migration

Nothing existing changed. The unified header keeps its own navigation shape;
`ntToHeaderNavigation(views)` and `ntFromHeaderNavigation(items)` convert
between the two, so an application can move its header menus into the engine
one region at a time. Hand-written sidebar lists can switch to the `nt-nav`
markup by rendering a region with `ntRenderNavTree` or `ntMountNavigation`.
