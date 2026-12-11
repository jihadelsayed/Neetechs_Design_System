import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ntCheckNavHref,
  ntComposeNavigation,
  ntCreateNavigation,
  ntFromHeaderNavigation,
  ntIsValidNavRoute,
  ntNavRouteMatches,
  ntNormalizeNavigation,
  ntRenderNavBar,
  ntRenderNavBreadcrumb,
  ntRenderNavMenu,
  ntRenderNavTree,
  ntSanitizeNavIcon,
  ntToHeaderNavigation,
  ntValidateNavigation,
} from '../dist/navigation/index.js';
import { ntRenderHeader } from '../dist/index.js';

// Demonstration fixtures: menus for an example application, not product data.
const projects = {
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
};
const defaults = [
  { id: 'home', label: 'Home', route: '/', exact: true, icon: 'home' },
  { id: 'help', label: 'Help', href: 'https://help.example.test', target: '_blank' },
];
const codes = (issues) => issues.map((issue) => issue.code);

test('simple menus normalize into a discriminated union', () => {
  const { items, issues } = ntNormalizeNavigation([
    ...defaults,
    { id: 'logout', label: 'Sign out', action: 'logout', danger: true },
    { kind: 'divider', id: 'd1' },
    { kind: 'section', id: 'more', label: 'More', children: [{ id: 'docs', label: 'Docs', href: '/docs' }] },
  ]);
  assert.deepEqual(issues, []);
  assert.deepEqual(items.map((item) => item.kind), ['route', 'link', 'action', 'divider', 'section']);
  assert.equal(items[1].external, true);
  assert.equal(items[1].target, '_blank');
  assert.equal(items[4].children[0].external, false);
});

test('nested submenus keep their structure and depth limit applies', () => {
  const { items, issues } = ntNormalizeNavigation([projects]);
  assert.deepEqual(issues, []);
  assert.equal(items[0].children[1].children[1].route, '/projects/settings/permissions');
  const limited = ntNormalizeNavigation([projects], { maxDepth: 2 });
  assert.deepEqual(codes(limited.issues), ['max-depth']);
  assert.equal(limited.items[0].children.length, 1, 'the too-deep group is dropped, its sibling stays');
});

test('invalid configurations are reported and dropped, never thrown', () => {
  const issues = ntValidateNavigation([
    { id: 'a', label: 'A', route: '/a' },
    { id: 'a', label: 'Again', route: '/b' },
    { id: '1bad', label: 'Bad id', route: '/c' },
    { id: 'both', label: 'Both', route: '/d', action: 'x' },
    { id: 'kindless', label: 'Nothing' },
    { id: 'nolabel', route: '/e' },
    { id: 'js', label: 'Script', href: 'javascript:alert(1)' },
    { id: 'data', label: 'Data', href: 'data:text/html,x' },
    { id: 'proto', label: 'Proto', route: '//evil.test' },
    { id: 'route-js', label: 'Route', route: 'javascript:alert(1)' },
    { id: 'act', label: 'Act', action: 'alert(1)' },
    { kind: 'route', id: 'mismatch', label: 'Mismatch', href: '/x' },
    { kind: 'divider', id: 'div', route: '/x' },
    'not an object',
  ]);
  assert.deepEqual(codes(issues), [
    'duplicate-id', 'invalid-id', 'conflicting-destination', 'invalid-kind', 'missing-label', 'invalid-href',
    'invalid-href', 'invalid-route', 'invalid-route', 'invalid-action', 'conflicting-destination', 'conflicting-destination', 'invalid-item',
  ]);
});

test('circular references are detected', () => {
  const group = { id: 'loop', label: 'Loop', children: [] };
  group.children = [{ id: 'leaf', label: 'Leaf', route: '/leaf' }, group];
  const { items, issues } = ntNormalizeNavigation([group]);
  assert.deepEqual(codes(issues), ['circular-reference']);
  assert.equal(items[0].children.length, 1);
});

test('all five composition modes', () => {
  const menus = [{ id: 'custom', label: 'Custom', route: '/custom' }];
  const ids = (mode) => ntComposeNavigation('header', { defaults, menus, menuMode: mode }).items.map((item) => item.id);
  assert.deepEqual(ids('default'), ['home', 'help']);
  assert.deepEqual(ids('append'), ['home', 'help', 'custom']);
  assert.deepEqual(ids('prepend'), ['custom', 'home', 'help']);
  assert.deepEqual(ids('replace'), ['custom']);
  assert.deepEqual(ids('none'), []);
  const clash = ntComposeNavigation('header', { defaults, menus: [{ id: 'home', label: 'Mine', route: '/mine' }], menuMode: 'append' });
  assert.deepEqual(clash.items.map((item) => item.label), ['Home', 'Help'], 'application menus cannot override platform ids');
  assert.deepEqual(codes(clash.issues), ['duplicate-id']);
  assert.deepEqual(codes(ntComposeNavigation('x', { menuMode: 'bogus' }).issues), ['invalid-item']);
});

test('route matching respects segment boundaries, exact routes and aliases', () => {
  assert.equal(ntNavRouteMatches('/projects', '/projects/42?tab=1#top'), true);
  assert.equal(ntNavRouteMatches('/projects', '/projects-old'), false);
  assert.equal(ntNavRouteMatches('/', '/anything'), false);
  assert.equal(ntNavRouteMatches('/projects', '/projects/42', true), false);
  const nav = ntCreateNavigation({
    regions: { sidebar: { defaults: [...defaults, projects, { id: 'reports', label: 'Reports', route: '/reports', activeRoutes: ['/analytics'] }] } },
    currentPath: '/projects/settings/general/advanced',
  });
  const view = nav.region('sidebar');
  assert.equal(view.activeId, 'general', 'the longest matching route wins');
  assert.deepEqual(view.trail.map((item) => item.id), ['projects', 'settings', 'general']);
  const projectsView = view.items.find((item) => item.id === 'projects');
  assert.equal(projectsView.inActiveTrail, true);
  assert.equal(projectsView.open, true, 'parents of the active entry expand');
  nav.setRoute('/analytics/q3');
  assert.equal(nav.region('sidebar').activeId, 'reports');
  nav.setRoute(null);
  assert.equal(nav.region('sidebar').activeId, null);
});

test('dynamic updates are validated and notify only the changed region', () => {
  const nav = ntCreateNavigation({ regions: { header: { defaults }, sidebar: { defaults: [projects] } } });
  const seen = { header: 0, sidebar: 0 };
  nav.subscribe('header', () => seen.header++);
  nav.subscribe('sidebar', () => seen.sidebar++);

  assert.deepEqual(nav.addItem('sidebar', { id: 'billing', label: 'Billing', route: '/billing' }, { after: 'projects' }), []);
  assert.deepEqual(nav.region('sidebar').items.map((item) => item.id), ['projects', 'billing']);
  assert.deepEqual(nav.addItem('sidebar', { id: 'audit', label: 'Audit', route: '/projects/settings/audit' }, { parentId: 'settings' }), []);
  assert.equal(nav.find('sidebar', 'audit').depth, 3);
  assert.deepEqual(codes(nav.addItem('sidebar', { id: 'general', label: 'Dup', route: '/dup' })), ['duplicate-id']);
  assert.deepEqual(codes(nav.addItem('sidebar', { id: 'orphan', label: 'Orphan', route: '/o' }, { parentId: 'missing' })), ['unknown-item']);

  nav.setBadge('sidebar', 'billing', { value: 120, tone: 'danger', label: '120 overdue invoices' });
  assert.equal(nav.find('sidebar', 'billing').badge.value, 120);
  assert.deepEqual(codes(nav.setBadge('sidebar', 'billing', { value: -1 })), ['invalid-badge']);
  nav.updateItem('sidebar', 'billing', { label: 'Invoices', icon: 'billing' });
  assert.equal(nav.find('sidebar', 'billing').text, 'Invoices');
  assert.deepEqual(codes(nav.updateItem('sidebar', 'billing', { label: '   ' })), ['invalid-update']);
  nav.setDisabled('sidebar', 'billing', true);
  assert.equal(nav.find('sidebar', 'billing').disabled, true);
  nav.setHidden('sidebar', 'billing', true);
  assert.equal(nav.find('sidebar', 'billing'), null);
  assert.equal(nav.removeItem('sidebar', 'audit'), true);
  assert.equal(nav.find('sidebar', 'audit'), null);

  assert.equal(seen.header, 0, 'header listeners never ran');
  const before = seen.sidebar;
  nav.setBadge('sidebar', 'general', null);
  assert.equal(seen.sidebar, before, 'a no-op update does not notify');
});

test('regions can be reconfigured at runtime without losing runtime patches', () => {
  const nav = ntCreateNavigation({ regions: { footer: { defaults } } });
  nav.updateItem('footer', 'help', { label: 'Support' });
  nav.setRegion('footer', { defaults, menuMode: 'append', menus: [{ id: 'privacy', label: 'Privacy', href: '/privacy' }] });
  assert.deepEqual(nav.region('footer').items.map((item) => item.text), ['Home', 'Support', 'Privacy']);
  assert.equal(nav.region('footer').mode, 'append');
});

test('custom actions run registered callbacks only', () => {
  const calls = [];
  const nav = ntCreateNavigation(
    { regions: { header: { defaults: [{ id: 'out', label: 'Sign out', action: 'logout', payload: 'all' }, { id: 'evil', label: 'X', action: 'notRegistered' }] } } },
    { actions: { logout: (activation) => calls.push(activation) } },
  );
  const events = [];
  nav.on('action', (activation) => events.push(activation.id));
  assert.equal(nav.activate('header', 'out'), 'action');
  assert.deepEqual(calls.map(({ id, action, payload }) => ({ id, action, payload })), [{ id: 'out', action: 'logout', payload: 'all' }]);
  assert.deepEqual(events, ['out']);
  assert.equal(nav.activate('header', 'evil'), 'ignored');
  assert.ok(codes(nav.getIssues()).includes('unknown-action'));
  assert.throws(() => nav.actions.register('logout', 'alert(1)'), TypeError, 'handlers must be functions, never code strings');
  nav.updateItem('header', 'out', { disabled: true });
  assert.equal(nav.activate('header', 'out'), 'ignored', 'disabled entries do not activate');
});

test('permission and conditional visibility, failing closed', () => {
  const nav = ntCreateNavigation(
    {
      regions: {
        sidebar: {
          defaults: [
            { id: 'public', label: 'Public', route: '/public' },
            { id: 'signin', label: 'Sign in', route: '/login', visibleWhen: { authenticated: false } },
            { id: 'admin', label: 'Admin', route: '/admin', visibleWhen: { authenticated: true, permissions: ['admin.view'] } },
            { id: 'beta', label: 'Beta', route: '/beta', visibleWhen: { flags: ['beta'], conditions: ['businessHours'] } },
            { id: 'broken', label: 'Broken', route: '/broken', visibleWhen: { roles: 'admin' } },
            { id: 'unknown', label: 'Unknown', route: '/u', visibleWhen: { conditions: ['notRegistered'] } },
            { kind: 'section', id: 'ops', label: 'Ops', children: [{ id: 'ops-only', label: 'Ops', route: '/ops', visibleWhen: { roles: ['ops'] } }] },
          ],
        },
      },
    },
    { conditions: { businessHours: () => true } },
  );
  const ids = () => nav.region('sidebar').items.map((item) => item.id);
  assert.deepEqual(ids(), ['public', 'signin'], 'empty sections disappear');
  nav.setContext({ authenticated: true, permissions: ['admin.view'], flags: ['beta'], roles: ['ops'] });
  assert.deepEqual(ids(), ['public', 'admin', 'beta', 'ops']);
  assert.ok(codes(nav.getIssues()).includes('invalid-visibility'));
  assert.ok(codes(nav.getIssues()).includes('unknown-condition'));
  nav.conditions.register('businessHours', () => false);
  nav.setContext({ flags: ['beta', 'other'] });
  assert.ok(!ids().includes('beta'));
});

test('dividers are tidied after visibility filtering', () => {
  const nav = ntCreateNavigation({
    regions: {
      menu: {
        defaults: [
          { kind: 'divider', id: 'lead' },
          { id: 'a', label: 'A', route: '/a' },
          { kind: 'divider', id: 'd1' },
          { id: 'hidden', label: 'H', route: '/h', hidden: true },
          { kind: 'divider', id: 'd2' },
          { id: 'b', label: 'B', route: '/b' },
          { kind: 'divider', id: 'trail' },
        ],
      },
    },
  });
  assert.deepEqual(nav.region('menu').items.map((item) => item.id), ['a', 'd1', 'b']);
});

test('external URL and route validation', () => {
  assert.deepEqual(ntCheckNavHref('https://example.test/a'), { href: 'https://example.test/a', external: true });
  assert.deepEqual(ntCheckNavHref('/docs'), { href: '/docs', external: false });
  assert.deepEqual(ntCheckNavHref('mailto:team@example.test'), { href: 'mailto:team@example.test', external: false });
  for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', 'vbscript:x', 'https://', 'http://a b', '/a\\b', ' https://x.test', 'file:///etc/passwd'])
    assert.equal(ntCheckNavHref(bad), null, bad);
  assert.equal(ntIsValidNavRoute('/a/b?c=1'), true);
  for (const bad of ['a', '//x', '/a b', 'https://x.test/a']) assert.equal(ntIsValidNavRoute(bad), false, bad);
});

test('translations resolve label keys and fall back to labels', () => {
  const nav = ntCreateNavigation(
    { regions: { header: { defaults: [{ id: 'home', label: 'Home', labelKey: 'nav.home', route: '/' }, { id: 'x', label: 'Fallback', labelKey: 'nav.missing', route: '/x' }] } } },
    { translate: (key) => ({ 'nav.home': 'Accueil' })[key] },
  );
  assert.deepEqual(nav.region('header').items.map((item) => item.text), ['Accueil', 'Fallback']);
  nav.setTranslator((key) => (key === 'nav.home' ? 'الرئيسية' : null));
  assert.equal(nav.region('header').items[0].text, 'الرئيسية');
});

test('router adapter receives plain route activations', async () => {
  const routes = [];
  const nav = ntCreateNavigation(
    { regions: { sidebar: { defaults: [projects] } }, currentPath: '/' },
    { router: { navigate: (route) => (routes.push(route), true) } },
  );
  const navigations = [];
  nav.on('navigate', (event) => navigations.push(event.route));
  assert.equal(nav.activate('sidebar', 'all-projects'), 'navigated');
  assert.deepEqual(routes, ['/projects']);
  assert.deepEqual(navigations, ['/projects']);
  assert.equal(nav.region('sidebar').activeId, 'all-projects');
  assert.equal(nav.activate('sidebar', 'settings'), 'toggled');
  nav.setRouter({ navigate: () => false });
  assert.equal(nav.activate('sidebar', 'general'), 'link', 'a router may decline and let the browser follow the link');
});

test('engines are isolated from each other', () => {
  const a = ntCreateNavigation({ regions: { header: { defaults } } });
  const b = ntCreateNavigation({ regions: { header: { defaults } } });
  a.addItem('header', { id: 'only-a', label: 'A', route: '/a' });
  a.icons.registerIcon('rocket', '<path d="M12 2v20"/>');
  assert.equal(b.find('header', 'only-a'), null);
  assert.equal(b.icons.hasIcon('rocket'), false);
});

test('renderers escape text and are server-safe (no DOM needed)', () => {
  const nav = ntCreateNavigation({
    regions: {
      sidebar: {
        defaults: [
          { id: 'x', label: '<img src=x onerror=alert(1)>', route: '/x', tooltip: '"><script>', className: 'app-item nt-hijack', badge: { value: 150 } },
          projects,
        ],
      },
    },
    currentPath: '/projects',
  });
  const view = nav.region('sidebar');
  const html = ntRenderNavTree(view, { label: 'Main <nav>', icons: nav.icons });
  assert.ok(!html.includes('<img') && !html.includes('<script'));
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /class="nt-nav__item app-item"/, 'nt- prefixed classes are refused');
  assert.match(html, /aria-label="Main &lt;nav&gt;"/);
  assert.match(html, /<span aria-hidden="true">99\+<\/span><span class="nt-sr-only">150<\/span>/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /aria-expanded="true" aria-controls="nt-nav-projects-list"/);
  assert.match(html, /<ul class="nt-nav__list nt-nav__list--nested" role="list" id="nt-nav-settings-list" hidden>/);
  assert.match(ntRenderNavTree(view, { label: 'Rail', variant: 'icons' }), /class="nt-nav nt-nav--icons"/);
  assert.match(ntRenderNavBar(view, { label: 'Top' }), /class="nt-navbar__trigger" data-nt-nav-id="projects" aria-expanded="false"/);
  assert.match(ntRenderNavMenu(view.items, { label: 'Actions' }), /role="menu"/);
  const crumbs = ntRenderNavBreadcrumb(view.trail, { label: 'Breadcrumb', leading: [{ text: 'Home', href: '/' }] });
  assert.match(crumbs, /<span class="nt-breadcrumb__text">Projects<\/span>/);
  assert.match(crumbs, /aria-current="page">All Projects</);
});

test('links to other sites announce it and use noopener', () => {
  const nav = ntCreateNavigation({ regions: { footer: { defaults } } });
  const html = ntRenderNavTree(nav.region('footer'), { label: 'Footer', variant: 'horizontal' });
  assert.match(html, /href="https:\/\/help.example.test" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /\(opens in a new tab\)/);
});

test('custom templates receive safe parts', () => {
  const nav = ntCreateNavigation({ regions: { sidebar: { defaults } } });
  const html = ntRenderNavTree(nav.region('sidebar'), {
    label: 'Main',
    itemContent: (view, parts) => `${parts.label}<span class="app-extra">${view.id === 'home' ? '★' : ''}</span>`,
  });
  assert.match(html, /<span class="nt-nav__label">Home<\/span><span class="app-extra">★<\/span>/);
});

test('icon registration accepts only SVG shapes', () => {
  assert.equal(ntSanitizeNavIcon('<path d="M1 1h2"/><circle cx="12" cy="12" r="3"></circle>'), '<path d="M1 1h2"/><circle cx="12" cy="12" r="3"></circle>');
  for (const bad of [
    '<script>alert(1)</script>', '<path d="M1" onload="x"/>', '<image href="x"/>', '<path d="M1" fill="url(#a)"/>',
    '<path d="M1"/><', 'text', '<g><path d="M1"/>', '<foreignObject></foreignObject>', '<path style="x"/>',
  ]) assert.equal(ntSanitizeNavIcon(bad), null, bad);
  const nav = ntCreateNavigation();
  assert.throws(() => nav.icons.registerIcon('bad', '<script></script>'));
  assert.throws(() => nav.icons.registerIcon('Bad Name', '<path d="M1"/>'));
});

test('backward compatibility with the unified header contract', () => {
  const nav = ntCreateNavigation({ regions: { header: { defaults: [...defaults, projects] } }, currentPath: '/projects/settings/general' });
  const headerNav = ntToHeaderNavigation(nav.region('header').items);
  assert.deepEqual(headerNav[0], { kind: 'link', id: 'home', label: 'Home', href: '/', internal: true });
  assert.equal(headerNav[2].kind, 'group');
  assert.equal(headerNav[2].current, true);
  assert.deepEqual(headerNav[2].children.map((child) => child.id), ['all-projects']);
  assert.deepEqual(headerNav[2].sections.map((section) => [section.id, section.children.map((child) => child.id)]), [['settings', ['general', 'permissions']]], 'nested groups become labelled panel sections');
  const html = ntRenderHeader({
    id: 'compat',
    brand: { label: 'Example', href: '/' },
    navigation: headerNav,
    labels: { primaryNavigation: 'Primary', mobileNavigation: 'Site', openNavigation: 'Open', closeNavigation: 'Close', account: 'Account', accountLoading: 'Loading' },
  });
  assert.match(html, /All Projects/);
  const back = ntFromHeaderNavigation(headerNav);
  assert.equal(back[0].route, '/');
  assert.equal(back[1].href, 'https://help.example.test');
  assert.deepEqual(ntValidateNavigation(back), []);
});
