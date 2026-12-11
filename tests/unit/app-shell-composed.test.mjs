import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NT_SHELL_DEFAULT_LABELS,
  NT_SIDEBAR_REGIONS,
  NT_FOOTER_REGIONS,
  ntCreateFooterConfig,
  ntCreateHeaderConfig,
  ntCreateShellConfig,
  ntCreateSidebarConfig,
  ntFooterNavigationRegions,
  ntRenderAppShell,
  ntRenderFooter,
  ntRenderHeader,
  ntRenderSidebar,
  ntSidebarNavigationRegions,
} from '../../dist/index.js';
import { ntCreateNavigation } from '../../dist/navigation/index.js';

// Demonstration fixtures: menus for an example application, not product data.
const sidebarOptions = { variant: 'collapsible', branding: { name: 'Example' }, menus: [{ id: 'home', label: 'Home', route: '/', exact: true, icon: 'home' }] };
const footerOptions = { copyright: { holder: 'Example Ltd', year: 2026 }, legalMenus: [{ id: 'privacy', label: 'Privacy policy', route: '/privacy' }] };
const header = ntCreateHeaderConfig({ id: 'app-header', variant: 'minimal', branding: { name: 'Example' } });

function engine() {
  return ntCreateNavigation({ regions: { ...ntSidebarNavigationRegions(sidebarOptions), ...ntFooterNavigationRegions(footerOptions) }, currentPath: '/' });
}

function region(html, name) {
  const start = html.indexOf(`data-nt-shell-region="${name}">`);
  assert.ok(start >= 0, `${name} region present`);
  const open = start + `data-nt-shell-region="${name}">`.length;
  // Region hosts contain exactly one root element (plus the header's drawer siblings); find the host's closing tag by depth.
  let depth = 1;
  const tag = /<(\/?)div\b[^>]*>/g;
  tag.lastIndex = open;
  let match;
  while ((match = tag.exec(html))) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) return html.slice(open, match.index);
  }
  throw new Error('unterminated region');
}

test('the shell composes every region with landmarks and a skip link', () => {
  const nav = engine();
  const config = ntCreateShellConfig({ header, sidebar: sidebarOptions, footer: footerOptions, slots: { banner: true, aside: true } }, nav);
  const html = ntRenderAppShell(config, { icons: nav.icons });
  assert.match(html, /^<div class="nt-app-shell nt-app-shell--composed" id="nt-app-shell" data-nt-app-shell><a class="nt-skip-link" href="#nt-app-shell-main" data-nt-shell-skip>Skip to main content<\/a>/);
  assert.match(html, /<header class="nt-header/);
  assert.match(html, /<nav class="nt-sidebar[^"]*" aria-label="Sidebar">/);
  assert.match(html, /<main class="nt-app-shell__content" id="nt-app-shell-main" tabindex="-1"><div class="nt-app-shell__slot" data-nt-shell-slot="content"><\/div><\/main>/);
  assert.match(html, /<aside class="nt-app-shell__aside" aria-label="Related"><div class="nt-app-shell__slot" data-nt-shell-slot="aside"><\/div><\/aside>/);
  assert.match(html, /<footer class="nt-footer/);
  assert.match(html, /<div class="nt-app-shell__main"><div class="nt-app-shell__slot" data-nt-shell-slot="banner"><\/div><div class="nt-app-shell__header"><button type="button" class="nt-icon-button nt-icon-button--ghost nt-app-shell__menu-toggle" data-nt-shell-menu="lg" aria-label="Open navigation" aria-expanded="false" aria-controls="nt-sidebar-panel">/);
  // Landmark order: banner, then main, then contentinfo; the sidebar precedes the main column.
  const order = ['<nav class="nt-sidebar', '<header class="nt-header', '<main', '<aside', '<footer'].map((token) => html.indexOf(token));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test('each region renders inside the shell exactly as it does standalone', () => {
  const nav = engine();
  const html = ntRenderAppShell(ntCreateShellConfig({ header, sidebar: sidebarOptions, footer: footerOptions }, nav), { icons: nav.icons });
  const sidebar = ntRenderSidebar(ntCreateSidebarConfig(sidebarOptions, {
    items: nav.region(NT_SIDEBAR_REGIONS.main).items,
    topItems: nav.region(NT_SIDEBAR_REGIONS.top).items,
    bottomItems: nav.region(NT_SIDEBAR_REGIONS.bottom).items,
  }), { icons: nav.icons });
  const footer = ntRenderFooter(ntCreateFooterConfig(footerOptions, {
    columns: nav.region(NT_FOOTER_REGIONS.main).items,
    legal: nav.region(NT_FOOTER_REGIONS.legal).items,
    social: nav.region(NT_FOOTER_REGIONS.social).items,
  }), { icons: nav.icons });
  assert.equal(region(html, 'sidebar'), sidebar);
  assert.equal(region(html, 'footer'), footer);
  assert.equal(region(html, 'header'), ntRenderHeader(header));
});

test('disabled regions are removed along with their grid track', () => {
  const nav = engine();
  const noSidebar = ntRenderAppShell(ntCreateShellConfig({ header, sidebar: { ...sidebarOptions, enabled: false }, footer: footerOptions }, nav));
  assert.match(noSidebar, /class="nt-app-shell nt-app-shell--composed nt-app-shell--no-sidebar"/);
  assert.doesNotMatch(noSidebar, /data-nt-shell-region="sidebar"|nt-app-shell__menu-toggle/);
  const bare = ntRenderAppShell(ntCreateShellConfig({}, null));
  assert.equal(bare, '<div class="nt-app-shell nt-app-shell--composed nt-app-shell--no-sidebar" id="nt-app-shell" data-nt-app-shell><a class="nt-skip-link" href="#nt-app-shell-main" data-nt-shell-skip>Skip to main content</a><div class="nt-app-shell__main"><div class="nt-app-shell__body"><main class="nt-app-shell__content" id="nt-app-shell-main" tabindex="-1"><div class="nt-app-shell__slot" data-nt-shell-slot="content"></div></main></div></div></div>');
  const noFooter = ntRenderAppShell(ntCreateShellConfig({ sidebar: sidebarOptions, footer: { enabled: false } }, nav));
  assert.doesNotMatch(noFooter, /<footer/);
  // Without a header the menu button still has a bar to sit in.
  assert.match(noFooter, /<div class="nt-app-shell__header"><button[^>]*nt-app-shell__menu-toggle/);
});

test('sidebar position and drawer bound drive the shell', () => {
  const nav = engine();
  const end = ntRenderAppShell(ntCreateShellConfig({ sidebar: { ...sidebarOptions, position: 'end' } }, nav));
  assert.match(end, /nt-app-shell--sidebar-end/);
  const drawer = ntRenderAppShell(ntCreateShellConfig({ sidebar: { ...sidebarOptions, variant: 'drawer' } }, nav));
  assert.match(drawer, /data-nt-shell-menu="always"/);
  const docked = ntRenderAppShell(ntCreateShellConfig({ sidebar: { ...sidebarOptions, offcanvasBelow: null } }, nav));
  assert.doesNotMatch(docked, /nt-app-shell__menu-toggle/);
  const collapsed = ntRenderAppShell(ntCreateShellConfig({ sidebar: sidebarOptions }, nav, { sidebarCollapsed: true }));
  assert.match(collapsed, /<nav class="nt-sidebar nt-sidebar--collapsed"/);
});

test('labels are localized and escaped; output is deterministic; ids are validated', () => {
  const config = ntCreateShellConfig({ id: 'workspace', labels: { skipLink: '<Zum Inhalt>', aside: 'Details & mehr' }, slots: { aside: true }, direction: 'rtl' });
  const html = ntRenderAppShell(config);
  assert.match(html, /id="workspace" data-nt-app-shell dir="rtl">/);
  assert.match(html, />&lt;Zum Inhalt&gt;<\/a>/);
  assert.match(html, /aria-label="Details &amp; mehr"/);
  assert.equal(ntRenderAppShell(config), html);
  assert.equal(config.labels.openNavigation, NT_SHELL_DEFAULT_LABELS.openNavigation);
  assert.throws(() => ntRenderAppShell({ ...config, id: '1"><x' }), /id must start with a letter/);
});
