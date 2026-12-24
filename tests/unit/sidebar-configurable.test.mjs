import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NT_SIDEBAR_DEFAULT_LABELS,
  NT_SIDEBAR_REGIONS,
  NT_SIDEBAR_VARIANTS,
  ntCreateMemoryAppearanceStorage,
  ntCreateSidebarConfig,
  ntCreateSidebarState,
  ntIsSidebarVariant,
  ntRenderSidebar,
  ntSidebarLength,
  ntSidebarNavigationRegions,
} from '../../dist/index.js';
import { ntCreateNavigation } from '../../dist/navigation/index.js';

// Demonstration fixtures: menus for an example application, not product data.
const menus = [
  { id: 'home', label: 'Home', route: '/', exact: true, icon: 'home' },
  {
    id: 'projects',
    label: 'Projects',
    icon: 'folder',
    badge: { value: 4, label: '4 open projects' },
    children: [
      { id: 'all', label: 'All projects', route: '/projects', exact: true },
      { id: 'settings', label: 'Settings', children: [{ id: 'access', label: 'Access', route: '/projects/settings/access' }] },
    ],
  },
  { kind: 'divider', id: 'd1' },
  { kind: 'section', id: 'tools', label: 'Tools', children: [{ id: 'export', label: 'Export', action: 'export' }] },
  { id: 'billing', label: 'Billing', route: '/billing', disabled: true, tooltip: 'Not available on this plan' },
];
const bottomMenus = [{ id: 'docs', label: 'Documentation', href: 'https://docs.example.test', target: '_blank' }];

function sidebar(options = {}, path = '/projects/settings/access') {
  const engine = ntCreateNavigation({ regions: ntSidebarNavigationRegions({ menus, bottomMenus, ...options }), currentPath: path });
  const content = {
    items: engine.region(NT_SIDEBAR_REGIONS.main).items,
    topItems: engine.region(NT_SIDEBAR_REGIONS.top).items,
    bottomItems: engine.region(NT_SIDEBAR_REGIONS.bottom).items,
  };
  return { engine, config: ntCreateSidebarConfig({ branding: { name: 'Example' }, ...options }, content) };
}

test('defaults resolve to a standard start sidebar with every region', () => {
  const config = ntCreateSidebarConfig();
  assert.equal(config.variant, 'standard');
  assert.equal(config.position, 'start');
  assert.equal(config.collapsible, false);
  assert.equal(config.collapsed, false);
  assert.equal(config.offcanvasBelow, 'lg');
  assert.deepEqual(config.labels, NT_SIDEBAR_DEFAULT_LABELS);
  assert.ok(Object.values(config.regions).every(Boolean));
  assert.equal(ntCreateSidebarConfig({ enabled: false }), null);
});

test('variants are presets over one renderer', () => {
  for (const variant of Object.keys(NT_SIDEBAR_VARIANTS)) {
    assert.ok(ntIsSidebarVariant(variant));
    const { config } = sidebar({ variant });
    const html = ntRenderSidebar(config);
    assert.match(html, new RegExp(`nt-sidebar-frame--${variant}\\b`));
    assert.match(html, /<nav class="nt-sidebar[^"]*" aria-label="Sidebar">/);
  }
  assert.equal(ntIsSidebarVariant('mega'), false);
  assert.equal(ntCreateSidebarConfig({ variant: 'mega' }).variant, 'standard');
  assert.equal(sidebar({ variant: 'icons' }).config.collapsed, true);
  assert.equal(sidebar({ variant: 'rail' }).config.regions.top, false);
  assert.equal(sidebar({ variant: 'drawer' }).config.offcanvasBelow, 'always');
  assert.match(ntRenderSidebar(sidebar({ variant: 'drawer' }).config), /nt-sidebar-frame--offcanvas-always/);
  assert.match(ntRenderSidebar(sidebar({ variant: 'floating' }).config), /class="nt-sidebar nt-sidebar--floating"/);
  assert.match(ntRenderSidebar(sidebar({ variant: 'compact' }).config), /class="nt-sidebar nt-sidebar--compact"/);
});

test('position, widths and features configure the frame', () => {
  const { config } = sidebar({ position: 'end', width: '18rem', collapsedWidth: '4rem', features: { collapseButton: true, branding: false, tooltips: false } });
  const html = ntRenderSidebar(config);
  assert.match(html, /nt-sidebar-frame--end/);
  assert.match(html, /style="--nt-sidebar-width: 18rem; --nt-sidebar-width-collapsed: 4rem"/);
  assert.doesNotMatch(html, /nt-sidebar__brand/);
  assert.doesNotMatch(html, /title="Not available/);
  assert.equal(config.collapsible, true);
  assert.equal(ntSidebarLength('260px'), '260px');
  assert.equal(ntSidebarLength('var(--nt-sidebar-width)'), 'var(--nt-sidebar-width)');
  for (const unsafe of ['10px; background: red', 'calc(1px)', 'url(x)', 'expression(1)', '']) assert.equal(ntSidebarLength(unsafe), undefined);
  assert.doesNotMatch(ntRenderSidebar(ntCreateSidebarConfig({ width: '1px;color:red' })), /style=/);
  assert.equal(ntCreateSidebarConfig({ collapsible: true, features: { collapseButton: false } }).collapsible, false);
});

test('menus render multi-level groups, sections, dividers, badges and states', () => {
  const html = ntRenderSidebar(sidebar().config);
  // Active item and its parent trail.
  assert.match(html, /<a class="nt-sidebar__item nt-sidebar__item--active" data-nt-nav-id="access" data-nt-sidebar-area="main" href="\/projects\/settings\/access" aria-current="page">/);
  assert.match(html, /nt-sidebar__group-trigger--trail" data-nt-nav-id="projects"/);
  assert.match(html, /nt-sidebar__group nt-sidebar__group--nested" data-state="open"><button[^>]*data-nt-nav-id="settings"[^>]*aria-expanded="true" aria-controls="nt-sidebar-main-settings-items"/);
  assert.match(html, /<hr class="nt-sidebar__divider">/);
  assert.match(html, /<div class="nt-sidebar__section" role="group" aria-labelledby="nt-sidebar-main-tools-heading"><span class="nt-sidebar__section-label" id="nt-sidebar-main-tools-heading">Tools<\/span>/);
  assert.match(html, /<button type="button" class="nt-sidebar__item" data-nt-nav-id="export" data-nt-sidebar-area="main">/);
  assert.match(html, /<span class="nt-sr-only">4 open projects<\/span>/);
  assert.match(html, /data-nt-nav-id="billing" data-nt-sidebar-area="main" aria-disabled="true" title="Not available on this plan">/);
  assert.match(html, /data-nt-nav-id="docs" data-nt-sidebar-area="bottom" href="https:\/\/docs.example.test" target="_blank" rel="noopener noreferrer">/);
  assert.match(html, /\(opens in a new tab\)/);
});

test('closed groups are inert except in an inline rail, where every item shows', () => {
  const closed = sidebar({}, '/billing');
  const html = ntRenderSidebar(closed.config);
  assert.match(html, /id="nt-sidebar-main-projects-items" inert>/);
  const rail = ntRenderSidebar({ ...closed.config, collapsed: true, railGroups: 'inline' });
  assert.doesNotMatch(rail, / inert>/);
  assert.match(rail, /class="nt-sidebar nt-sidebar--collapsed"/);
});

test('every engine composition mode reaches the sidebar', () => {
  const defaults = { main: [{ id: 'dash', label: 'Dashboard', route: '/' }] };
  const extra = [{ id: 'extra', label: 'Extra', route: '/extra' }];
  const ids = (mode, items = extra) => {
    const engine = ntCreateNavigation({ regions: ntSidebarNavigationRegions({ menuMode: mode, menus: items }, defaults) });
    return engine.region('sidebar').items.map((item) => item.id);
  };
  assert.deepEqual(ids('default'), ['dash']);
  assert.deepEqual(ids('append'), ['dash', 'extra']);
  assert.deepEqual(ids('prepend'), ['extra', 'dash']);
  assert.deepEqual(ids('replace'), ['extra']);
  assert.deepEqual(ids('none'), []);
  const noMode = ntCreateNavigation({ regions: ntSidebarNavigationRegions({ menus: extra }, defaults) });
  assert.deepEqual(noMode.region('sidebar').items.map((item) => item.id), ['dash', 'extra']);
});

test('custom regions use slot outlets and can replace defaults', () => {
  const { config } = sidebar({ features: { workspaceSwitcher: true } });
  const html = ntRenderSidebar({ ...config, outlets: { brand: 'replace', top: 'append', navigation: 'append', bottom: 'replace', footer: 'append' } });
  assert.match(html, /<div class="nt-sidebar__brand"><div class="nt-sidebar__slot" data-nt-sidebar-slot="brand"><\/div>/);
  assert.match(html, /<div class="nt-sidebar__top"><div class="nt-sidebar__slot" data-nt-sidebar-slot="top"><\/div><\/div>/);
  assert.match(html, /data-nt-nav-id="home"[\s\S]*data-nt-sidebar-slot="navigation"/);
  assert.match(html, /<div class="nt-sidebar__bottom"><div class="nt-sidebar__slot" data-nt-sidebar-slot="bottom"><\/div><\/div>/);
  assert.match(html, /<div class="nt-sidebar__footer"><div class="nt-sidebar__slot" data-nt-sidebar-slot="footer"><\/div><\/div>/);
  const disabled = ntRenderSidebar({ ...config, regions: { ...config.regions, top: false }, outlets: { top: 'append' } });
  assert.doesNotMatch(disabled, /data-nt-sidebar-slot="top"/);
});

test('output is escaped, deterministic and rejects unsafe ids and URLs', () => {
  const config = ntCreateSidebarConfig({
    branding: { name: '<b>Acme</b>', subtitle: '"quoted"', logo: 'javascript:alert(1)', homeRoute: '//evil.example' },
    search: { label: 'Search <all>', action: 'open-search', shortcut: 'Ctrl K' },
  });
  const html = ntRenderSidebar(config);
  assert.ok(!html.includes('<b>Acme'));
  assert.match(html, /&lt;b&gt;Acme&lt;\/b&gt;/);
  assert.doesNotMatch(html, /javascript:/);
  assert.doesNotMatch(html, /data-nt-sidebar-internal/);
  assert.match(html, /data-nt-sidebar-action="open-search"/);
  assert.equal(ntRenderSidebar(config), html);
  assert.throws(() => ntRenderSidebar({ ...config, id: '1"><x' }), /id must start with a letter/);
});

test('collapse control reflects state and labels', () => {
  const expanded = ntRenderSidebar(sidebar({ collapsible: true }).config);
  assert.match(expanded, /data-nt-sidebar-collapse aria-expanded="true" aria-controls="nt-sidebar-panel"><svg[^>]*>.*?<\/svg><span class="nt-sidebar__item-label">Collapse sidebar<\/span>/);
  const collapsed = ntRenderSidebar(sidebar({ collapsible: true, defaultCollapsed: true, labels: { expand: 'Ausklappen' } }).config);
  assert.match(collapsed, /aria-expanded="false"[^>]*title="Ausklappen"/);
  assert.match(collapsed, />Ausklappen</);
  assert.equal(sidebar({ defaultCollapsed: true }).config.collapsed, false, 'a non-collapsible standard sidebar ignores defaultCollapsed');
});

test('sidebar state persists only the collapse preference', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const state = ntCreateSidebarState({ storage, storageKey: 'nt-sidebar:app:collapsed' });
  const seen = [];
  const stop = state.subscribe((snapshot) => seen.push(snapshot));
  state.setCollapsed(true);
  assert.equal(storage.getItem('nt-sidebar:app:collapsed'), '1');
  state.setPeek(true);
  assert.equal(state.get().rail, false);
  state.setOpen(true);
  state.setCollapsed(false);
  assert.equal(storage.getItem('nt-sidebar:app:collapsed'), '0');
  state.setAutoCollapsed(true);
  assert.equal(state.get().rail, true);
  state.toggleCollapsed();
  assert.equal(state.get().peek, true, 'the control expands temporarily while the viewport forces the rail');
  assert.equal(storage.getItem('nt-sidebar:app:collapsed'), '0');
  stop();
  const count = seen.length;
  state.setOpen(false);
  assert.equal(seen.length, count);
  // A new instance reads the stored preference; another key is independent.
  assert.equal(ntCreateSidebarState({ storage, storageKey: 'nt-sidebar:app:collapsed', defaultCollapsed: true }).get().collapsed, false);
  assert.equal(ntCreateSidebarState({ storage, storageKey: 'nt-sidebar:other:collapsed', defaultCollapsed: true }).get().collapsed, true);
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() {} };
  const safe = ntCreateSidebarState({ storage: broken, storageKey: 'k', defaultCollapsed: true });
  assert.equal(safe.get().collapsed, true);
  assert.doesNotThrow(() => safe.setCollapsed(false));
});

test('RTL direction and logical classes', () => {
  const html = ntRenderSidebar(ntCreateSidebarConfig({ direction: 'rtl', position: 'end' }));
  assert.match(html, /nt-sidebar-frame--end[^"]*" id="nt-sidebar" data-nt-sidebar-frame dir="rtl"/);
});
