import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ntCreateFooterConfig,
  ntCreateHeaderConfig,
  ntCreateLanguageMenu,
  ntCreateShellConfig,
  ntCreateSidebarConfig,
  ntLocaleHref,
  ntRenderAppShell,
  ntRenderHeader,
  ntRenderLanguageSelector,
  ntRenderSidebar,
} from '../../dist/index.js';
import { ntRenderHeaderOverflow } from '../../dist/shell/header/unified-header.js';
import { ntCreateNavigation } from '../../dist/navigation/index.js';

const engine = (items) => ntCreateNavigation({ regions: { sidebar: { defaults: items } } }).region('sidebar').items;
const MENU = [
  { id: 'home', label: 'Home', icon: 'home', route: '/' },
  { id: 'plain', label: 'Plain', route: '/plain' },
  { id: 'team', label: 'Team', icon: 'users', children: [{ id: 'members', label: 'Members', route: '/team/members' }] },
];
const sidebar = (options, content = {}) => ntRenderSidebar(ntCreateSidebarConfig(options, { items: engine(MENU), ...content }));

test('sidebar icon modes: no letter tiles in expanded lists', () => {
  const auto = sidebar({});
  assert.ok(!auto.includes('nt-sidebar__item-initial'));
  assert.match(auto, /<span class="nt-sidebar__item-icon" aria-hidden="true"><\/span><span class="nt-sidebar__item-label">Plain/, 'labels stay aligned beside icons');
  const none = sidebar({ iconMode: 'none' });
  assert.ok(!/data-nt-nav-id="home"[^>]*><svg/.test(none));
  assert.match(sidebar({ iconMode: 'all' }), /nt-sidebar__item-initial[^>]*>P</);
  assert.match(sidebar({ iconMode: 'none', variant: 'icons' }), /nt-sidebar__item-icon/, 'the rail always shows something');
});

test('a list without any icon renders text only', () => {
  const html = ntRenderSidebar(ntCreateSidebarConfig({}, { items: engine([{ id: 'a', label: 'A', route: '/a' }]) }));
  assert.ok(!html.includes('nt-sidebar__item-icon'));
});

test('rail groups are submenus by default and inline on request', () => {
  const flyout = sidebar({ variant: 'icons' });
  assert.match(flyout, /data-nt-sidebar-flyout aria-expanded="false" aria-controls="[^"]+"/);
  assert.match(flyout, /<div class="nt-sidebar__flyout"[^>]*hidden>.*Members/);
  assert.ok(!sidebar({ variant: 'icons', railGroups: 'inline' }).includes('data-nt-sidebar-flyout'));
  assert.ok(!sidebar({}).includes('data-nt-sidebar-flyout'));
});

test('sidebar filter, footnote, resize handle and density are opt-in', () => {
  const plain = sidebar({});
  for (const part of ['data-nt-sidebar-filter', 'nt-sidebar__footnote', 'data-nt-sidebar-resize', 'nt-sidebar--spacious']) assert.ok(!plain.includes(part), part);
  const html = sidebar({ filter: { label: 'Filter <menu>', emptyLabel: 'None' }, footnote: 'v1.2', resizable: true, density: 'spacious' });
  assert.match(html, /placeholder="Filter &lt;menu&gt;"/);
  assert.match(html, /nt-sidebar__footnote">v1\.2</);
  assert.match(html, /role="separator" tabindex="0" aria-orientation="vertical"/);
  assert.match(html, /nt-sidebar--spacious/);
});

test('status dots keep a spoken label', () => {
  const html = ntRenderSidebar(ntCreateSidebarConfig({}, { items: engine([{ id: 'a', label: 'A', route: '/a', badge: { value: 1, dot: true, tone: 'success', label: 'Online' } }]) }));
  assert.match(html, /nt-sidebar__status--success"><span class="nt-sr-only">Online</);
});

test('the More menu copies every entry and stays out of server markup', () => {
  const link = (id) => ({ kind: 'link', id, label: id, href: `/${id}`, internal: true });
  const config = ntCreateHeaderConfig({ labels: { more: 'Mer' } }, { navigation: [link('one'), link('two')] });
  assert.ok(!ntRenderHeader(config).includes('data-nt-more'));
  const html = ntRenderHeaderOverflow(config);
  assert.match(html, /data-nt-more hidden><button class="nt-navbar__trigger"[^>]*><span class="nt-header__entry-label">Mer</);
  assert.equal(html.match(/data-nt-more-entry="\d+"/g).length, 2);
  assert.equal(ntRenderHeaderOverflow(ntCreateHeaderConfig({}, { navigation: [link('one')] })), '');
});

const LANGUAGES = [{ code: 'en', nativeName: 'English' }, { code: 'sv', nativeName: 'Svenska', name: 'Swedish' }, { code: 'ar', nativeName: 'العربية', name: 'Arabic' }];

test('language menu shows the current name and code and links to localized routes', () => {
  const menu = ntCreateLanguageMenu({ languages: LANGUAGES, current: 'sv', href: (code) => ntLocaleHref('/sv/jobs?q=1#top', code, { locales: ['en', 'sv', 'ar'] }) });
  const html = ntRenderLanguageSelector(menu);
  assert.match(html, /aria-label="Language: Svenska \(SV\)"/);
  assert.match(html, /href="\/ar\/jobs\?q=1#top"[^>]*hreflang="ar"/);
  assert.match(html, /hreflang="sv" aria-current="true"/);
  assert.match(html, /<span class="nt-header__choice-label" lang="ar">/);
  assert.match(ntRenderHeader(ntCreateHeaderConfig({}, { language: menu })), /nt-header__control-code">SV</);
});

test('language menus filter only long lists', () => {
  const filter = { label: 'Find a language', emptyLabel: 'No match' };
  assert.equal(ntCreateLanguageMenu({ languages: LANGUAGES, current: 'en', filter }).filter, undefined);
  const many = Array.from({ length: 12 }, (_, index) => ({ code: `x${index}`, nativeName: `Language ${index}` }));
  assert.match(ntRenderLanguageSelector(ntCreateLanguageMenu({ languages: many, current: 'x1', filter })), /data-nt-choice-filter/);
});

test('locale links keep path, query and fragment and stay on this origin', () => {
  const options = { locales: ['en', 'sv', 'pt-BR'] };
  assert.equal(ntLocaleHref('/jobs', 'sv', options), '/sv/jobs');
  assert.equal(ntLocaleHref('/', 'sv', options), '/sv/');
  assert.equal(ntLocaleHref('/en', 'sv', options), '/sv/');
  assert.equal(ntLocaleHref('https://a.test/pt-br/x/?a=/en/#en', 'en', options), '/en/x/?a=/en/#en');
  assert.equal(ntLocaleHref('/sv/x', 'en', { ...options, unprefixed: 'en' }), '/x');
  assert.equal(ntLocaleHref('/en//evil.test', 'en', { ...options, unprefixed: 'en' }), '/evil.test');
  assert.equal(ntLocaleHref('/english/x', 'sv', options), '/sv/english/x');
});

test('hidden and workspace footers', () => {
  assert.equal(ntCreateFooterConfig({ variant: 'hidden', copyright: { holder: 'N' } }), null);
  assert.equal(ntCreateFooterConfig({ variant: 'workspace' }).regions.navigation, false);
  assert.equal(ntCreateFooterConfig({ variant: 'marketing' }).regions.navigation, true);
});

test('shell layouts are presets that single options override', () => {
  const html = (options) => ntRenderAppShell(ntCreateShellConfig(options));
  assert.ok(!html({}).includes('nt-app-shell--layout'));
  assert.match(html({ layout: 'documentation' }), /nt-app-shell--layout-documentation nt-app-shell--content-readable/);
  assert.match(html({ layout: 'split' }), /nt-app-shell--scroll-regions/);
  assert.ok(!html({ layout: 'split', scroll: 'page' }).includes('scroll-regions'));
  assert.ok(!html({ layout: 'constructor' }).includes('constructor'));
  const slots = html({ slots: { secondary: true, toolbar: true, status: true } });
  for (const name of ['secondary', 'toolbar', 'status']) assert.ok(slots.includes(`data-nt-shell-slot="${name}"`), name);
});

test('one current item across sidebar regions: the most specific route wins', () => {
  const nav = ntCreateNavigation({
    currentPath: '/automation/settings',
    regions: {
      main: { defaults: [{ id: 'automation', label: 'Automation', route: '/automation' }] },
      bottom: { defaults: [{ id: 'preferences', label: 'Preferences', route: '/preferences', activeRoutes: ['/automation/settings'] }] },
    },
  });
  const html = ntRenderSidebar(ntCreateSidebarConfig({}, { items: nav.region('main').items, bottomItems: nav.region('bottom').items }));
  assert.equal(html.match(/aria-current="page"/g).length, 1);
  assert.match(html, /<a[^>]*(data-nt-nav-id="preferences"[^>]*aria-current="page"|aria-current="page"[^>]*data-nt-nav-id="preferences")/);
});
