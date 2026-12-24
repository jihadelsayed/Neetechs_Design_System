# Composed application shell

The application shell is **opt-in**. The [configurable header](header-configuration.md),
[sidebar](sidebar-configuration.md) and [footer](footer-configuration.md)
each work on their own. `ntRenderAppShell` and `ntMountAppShell` only arrange
them in one layout and add what a full page needs:

- landmarks;
- a skip link;
- a menu button for the sidebar drawer;
- three slots.

The hand-written `.nt-app-shell` layout in [site chrome](site-chrome.md#workspace-sidebar)
is unchanged.

## Basic installation

```ts
import {
  ntCreateHeaderConfig,
  ntFooterNavigationRegions,
  ntMountAppShell,
  ntSidebarNavigationRegions,
} from '@neetechs/ui';
import { ntCreateNavigation } from '@neetechs/ui/navigation';
import '@neetechs/ui/styles.css';

const sidebar = { variant: 'collapsible', menus: [{ id: 'home', label: 'Home', route: '/', icon: 'home' }] };
const footer = { variant: 'compact', copyright: { holder: 'Neetechs', year: 2026 } };
const engine = ntCreateNavigation({
  regions: { ...ntSidebarNavigationRegions(sidebar), ...ntFooterNavigationRegions(footer) },
  currentPath: location.pathname,
});
const shell = ntMountAppShell(document.querySelector('#app')!, engine, {
  header: ntCreateHeaderConfig({ variant: 'minimal', regions: { navigation: false } }),
  sidebar,
  footer,
}, {
  onRender: (root) => root.querySelector('[data-nt-shell-slot="content"]')?.append(page),
});
```

For server rendering, use `ntCreateShellConfig(options, engine)` and
`ntRenderAppShell(config)`. They produce the same markup the browser mounts.

## Structure

The shell renders this structure:

```html
<div class="nt-app-shell nt-app-shell--composed" id="nt-app-shell" data-nt-app-shell>
  <a class="nt-skip-link" href="#nt-app-shell-main" data-nt-shell-skip>Skip to main content</a>
  <div class="nt-app-shell__region" data-nt-shell-region="sidebar"><!-- ntRenderSidebar output --></div>
  <div class="nt-app-shell__main">
    <div class="nt-app-shell__slot" data-nt-shell-slot="banner"></div>
    <div class="nt-app-shell__header">
      <button type="button" class="nt-app-shell__menu-toggle" aria-label="Open navigation"></button>
      <div class="nt-app-shell__region" data-nt-shell-region="header"><!-- ntRenderHeader output --></div>
    </div>
    <div class="nt-app-shell__body">
      <main class="nt-app-shell__content" id="nt-app-shell-main" tabindex="-1">
        <div class="nt-app-shell__slot" data-nt-shell-slot="content"></div>
      </main>
      <aside class="nt-app-shell__aside" aria-label="Related">
        <div class="nt-app-shell__slot" data-nt-shell-slot="aside"></div>
      </aside>
    </div>
    <div class="nt-app-shell__region" data-nt-shell-region="footer"><!-- ntRenderFooter output --></div>
  </div>
</div>
```

- **Regions:** each region's markup is exactly what its own renderer produces
  standalone, and each mounts with its own controller (`ntMountHeader`,
  `ntMountSidebar`, `ntMountFooter`). The region and slot hosts use
  `display: contents`, so they do not affect layout.
- **Landmarks:** the shell yields one banner (header), the sidebar's
  navigation, one main, an optional complementary landmark (the aside slot)
  and one contentinfo (footer).
- **Skip link:** it is the first tab stop. It moves focus to `main` without
  changing the URL, so client-side routers are not involved.
- **Menu button:** it opens the sidebar drawer and follows the sidebar's
  `offcanvasBelow` bound. It is hidden when the sidebar never becomes a drawer.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `id` | `'nt-app-shell'` | Shell id; `main` gets `<id>-main`. |
| `header` | none | A resolved header (`ntCreateHeaderConfig`). |
| `sidebar` | none | Sidebar options. `null` or `enabled: false` removes the sidebar and its grid column. |
| `footer` | none | Footer options. `null` or `enabled: false` removes the footer. |
| `slots` | content only | `banner`, `toolbar`, `secondary`, `content`, `aside`, `status`. |
| `layout` | `'workspace'` | `workspace`, `dashboard`, `public`, `documentation`, `settings`, `split`, `centered`, `fullscreen`, `embedded`, `auth`. Presets in `NT_SHELL_LAYOUTS`. |
| `contentWidth` | per layout | `full`, `wide`, `readable` or `centered`. |
| `scroll` | per layout | `page` scrolls the document. `regions` fills the window and scrolls content, aside and secondary region separately. |
| `labels` | English | `skipLink`, `aside`, `openNavigation`. |
| `direction` | inherited | `'ltr'` or `'rtl'`. |

Mount options pass through to the regions: `header` (the header mount
options), `sidebar` (the sidebar mount options; the shell supplies
`menuToggle`) and `footer`. `onRender` runs after each render, for filling
slots.

`NtShellMount` gives access to `header`, `sidebar`, `footer` and `main`. It
also provides two methods:

- `update(options)` updates the regions in place. When regions are added or
  removed, or the sidebar position, variant or drawer bound changes, it
  rebuilds instead, keeping slot content.
- `destroy()` releases every region controller and shell listener in one call,
  including an open drawer's focus trap and scroll lock.

## Layout

- **Sidebar column:** the sidebar is the first grid column, sized by the
  sidebar itself: full width, the rail, or zero when it is a drawer.
- **Sidebar position:** `position: 'end'` moves it to the inline end. RTL
  mirrors both positions.
- **Main column:** the main column stacks the banner, the header bar, the body
  (content, and the aside on wide screens) and the footer. The footer stays at
  the bottom of short pages.
- **Narrow screens:** below 64rem, the aside moves under the content.

## When to use regions alone

Use the regions on their own when the page already has its own layout, when
only one region is needed, or when the shell structure does not fit. Every
region, and every behavior helper, keeps working without the shell.
