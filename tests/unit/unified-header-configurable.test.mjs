import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ntRenderHeader } from '../../dist/shell/header/unified-header.js';
import { NT_HEADER_DEFAULT_LABELS, ntCreateHeaderConfig, ntHeaderNavigationRegion } from '../../dist/shell/header/unified-header.configure.js';
import { NT_HEADER_VARIANTS } from '../../dist/shell/header/unified-header.variants.js';
import { ntCreateNavigation, ntToHeaderNavigation } from '../../dist/navigation/index.js';

// Demonstration fixtures: example menus and account data, not product data.
const products = {
  id: 'products',
  label: 'Products',
  children: [
    { id: 'editor', label: 'Editor', route: '/editor' },
    { id: 'converter', label: 'Converter', route: '/converter', badge: { value: 3, label: '3 new' } },
    { id: 'more', label: 'More tools', children: [{ id: 'docs', label: 'Docs', href: 'https://docs.example.test', target: '_blank' }] },
  ],
};

function headerNav(options, path = '/converter') {
  const nav = ntCreateNavigation({ regions: { header: ntHeaderNavigationRegion(options, [{ id: 'home', label: 'Home', route: '/', exact: true }]) }, currentPath: path });
  return ntToHeaderNavigation(nav.region('header').items);
}

test('defaults render a working header from an empty configuration', () => {
  const config = ntCreateHeaderConfig();
  assert.equal(config.id, 'nt-header');
  assert.equal(config.variant, 'dashboard');
  assert.equal(config.presentation, 'sticky');
  assert.deepEqual(config.labels, NT_HEADER_DEFAULT_LABELS);
  assert.equal(config.account, undefined, 'no account area is invented');
  const html = ntRenderHeader(config);
  assert.match(html, /<header class="nt-header nt-header--sticky nt-header--dashboard" id="nt-header"/);
  assert.match(html, /class="nt-header__brand" data-nt-header-item="brand" href="\/" data-nt-header-internal/);
  assert.match(html, /<img class="nt-header__logo" src="https:\/\/neetechs.com\/logo%20-%20128.png" alt="">/);
  assert.equal(ntCreateHeaderConfig({ enabled: false }), null);
});

test('branding: app name, platform label, logo-only, text-only, size and theme variants', () => {
  const app = ntRenderHeader(ntCreateHeaderConfig({ branding: { name: 'My Application', subtitle: 'Workspace', logo: '/assets/logo.svg', homeRoute: '/home', logoWidth: 120, logoHeight: 32, logoSize: 'lg' } }));
  assert.match(app, /class="nt-header__brand nt-header__brand--logo-lg"[^>]*href="\/home"/);
  assert.match(app, /src="\/assets\/logo.svg" alt="" width="120" height="32"/);
  assert.match(app, /<span class="nt-header__brand-name">My Application<\/span><span class="nt-header__subtitle">Workspace<\/span><span class="nt-header__platform">Neetechs<\/span>/);

  const logoOnly = ntRenderHeader(ntCreateHeaderConfig({ branding: { name: 'Studio', logo: '/s.svg', display: 'logo' } }));
  assert.match(logoOnly, /<img class="nt-header__logo" src="\/s.svg" alt=""><span class="nt-sr-only">Studio<\/span>/, 'logo-only keeps an accessible name');

  const textOnly = ntRenderHeader(ntCreateHeaderConfig({ branding: { name: 'Studio', logo: '/s.svg', display: 'text', showNeetechsBrand: false } }));
  assert.doesNotMatch(textOnly.split('<aside')[0], /<img/);
  assert.doesNotMatch(textOnly, /nt-header__platform/);

  const themed = ntRenderHeader(ntCreateHeaderConfig({ branding: { logo: '/light.svg', logoVariants: { dark: '/dark.svg', 'high-contrast': 'javascript:alert(1)' } } }));
  assert.match(themed, /data-nt-logo-theme="light" src="\/light.svg"/);
  assert.match(themed, /data-nt-logo-theme="dark" src="\/dark.svg"/);
  assert.match(themed, /data-nt-logo-theme="high-contrast" src="\/light.svg"/, 'unsafe variant falls back to the base logo');
  assert.doesNotMatch(themed, /javascript:/);
});

test('every variant uses the same renderer with its own region preset', () => {
  for (const [variant, preset] of Object.entries(NT_HEADER_VARIANTS)) {
    const config = ntCreateHeaderConfig({ variant }, {
      navigation: headerNav({ menuMode: 'append', menus: [products] }),
      search: { kind: 'action', label: 'Search', action: 'open-search', shortcut: '/' },
      account: { state: 'guest', items: [{ kind: 'link', id: 'login', label: 'Sign in', href: '/login' }] },
    });
    const html = ntRenderHeader(config);
    assert.match(html, new RegExp(`class="nt-header[^"]*nt-header--${variant}"`), variant);
    assert.equal(/class="nt-navbar"/.test(html), preset.regions.navigation, `${variant} navigation`);
    assert.equal(/class="nt-header__search"/.test(html.split('<aside')[0]), preset.regions.search, `${variant} search`);
    assert.equal(/id="nt-header-account-trigger"/.test(html), preset.regions.account, `${variant} account`);
  }
  assert.match(ntRenderHeader(ntCreateHeaderConfig({ position: 'fixed' })), /nt-header--fixed/);
  assert.match(ntRenderHeader(ntCreateHeaderConfig({ position: 'static' })), /<header class="nt-header nt-header--dashboard"/);
});

test('menus come from the navigation engine: modes, nesting, active trail, badges, new tabs', () => {
  const append = headerNav({ menuMode: 'append', menus: [products] });
  assert.deepEqual(append.map((item) => item.id), ['home', 'products']);
  assert.deepEqual(headerNav({ menuMode: 'replace', menus: [products] }).map((item) => item.id), ['products']);
  assert.deepEqual(headerNav({ menuMode: 'prepend', menus: [products] }).map((item) => item.id), ['products', 'home']);
  assert.deepEqual(headerNav({ menuMode: 'none', menus: [products] }), []);
  assert.deepEqual(headerNav({}).map((item) => item.id), ['home']);

  const html = ntRenderHeader(ntCreateHeaderConfig({}, { navigation: append }));
  assert.match(html, /<li class="nt-navbar__item nt-navbar__item--active"><button class="nt-navbar__trigger"/);
  assert.match(html, /data-nt-header-item="converter" href="\/converter" data-nt-header-internal aria-current="page"/);
  assert.match(html, /<span aria-hidden="true">3<\/span><span class="nt-sr-only">3 new<\/span>/);
  assert.match(html, /role="group" aria-labelledby="nt-header-nav-1-section-0"><span class="nt-header__panel-heading" id="nt-header-nav-1-section-0">More tools<\/span>/);
  assert.match(html, /href="https:\/\/docs.example.test" target="_blank" rel="noopener noreferrer"><span class="nt-header__entry-label">Docs<\/span><span class="nt-sr-only"> \(opens in a new tab\)<\/span>/);
  assert.match(html, /aria-label="Products: More tools"/, 'nested sections appear in the mobile drawer');
});

test('feature toggles remove content; enabled features never invent content', () => {
  const content = {
    appearance: { label: 'Theme', selectedId: 'dark', choices: [{ id: 'dark', label: 'Dark', action: 'theme:dark' }] },
    language: { label: 'Language', selectedId: 'en', choices: [{ id: 'en', label: 'English', action: 'lang:en' }] },
    notifications: { label: 'Notifications', emptyLabel: 'Nothing new', items: [] },
    appSwitcher: { kind: 'group', id: 'apps', label: 'Apps', children: [{ kind: 'link', id: 'app-a', label: 'App A', href: 'https://a.example.test' }] },
    help: { kind: 'group', id: 'help', label: 'Help', children: [{ kind: 'link', id: 'docs', label: 'Documentation', href: '/docs' }] },
    settings: { kind: 'link', id: 'settings', label: 'Settings', href: '/settings', internal: true },
    search: { kind: 'form', label: 'Search', href: '/search', param: 'query', placeholder: 'Search projects' },
  };
  const all = ntRenderHeader(ntCreateHeaderConfig({}, content));
  for (const id of ['appearance', 'language', 'notifications', 'apps', 'help']) assert.match(all, new RegExp(`id="nt-header-${id}-trigger"`), id);
  assert.match(all, /data-nt-header-item="settings" href="\/settings"/);
  assert.match(all, /<form class="nt-header__search nt-header__search--form" role="search" action="\/search" method="get"><label class="nt-sr-only" for="nt-header-search-input">Search<\/label>/);
  assert.match(all, /name="query" placeholder="Search projects"/);

  const none = ntRenderHeader(ntCreateHeaderConfig({ features: { themeSwitcher: false, languageSelector: false, notifications: false, appSwitcher: false, help: false, settings: false, search: false } }, content));
  for (const id of ['appearance', 'language', 'notifications', 'apps', 'help']) assert.doesNotMatch(none, new RegExp(`id="nt-header-${id}-trigger"`), id);
  assert.doesNotMatch(none, /role="search"|data-nt-header-item="settings"/);

  const auth = ntCreateHeaderConfig({ features: { authentication: true } });
  assert.deepEqual(auth.account, { state: 'loading' }, 'unknown session state renders as loading, not guest');
  assert.equal(ntCreateHeaderConfig({ features: { authentication: false } }, { account: { state: 'guest', items: [] } }).account, undefined);
});

test('authentication presentation states', () => {
  const render = (account) => ntRenderHeader(ntCreateHeaderConfig({}, { account }));
  assert.match(render({ state: 'loading' }), /class="nt-skeleton nt-skeleton--button" role="status" aria-label="Checking account"/);
  assert.match(render({ state: 'guest', items: [{ kind: 'link', id: 'login', label: 'Sign in', href: '/login' }, { kind: 'link', id: 'signup', label: 'Register', href: '/register' }] }), /data-nt-header-item="signup" href="\/register"/);

  const signedIn = render({
    state: 'authenticated',
    identity: { name: 'Sample Person', detail: 'Example organization', subscription: { label: 'Pro plan', tone: 'success' }, avatarUrl: '/avatar.png' },
    items: [{ kind: 'link', id: 'myaccount', label: 'MyAccount', href: 'https://myaccount.example.test' }, { kind: 'action', id: 'signout', label: 'Sign out', action: 'host.logout', danger: true }],
  });
  assert.match(signedIn, /aria-label="Account: Sample Person"/);
  assert.match(signedIn, /<span class="nt-profile-menu__detail">Example organization<\/span><span class="nt-badge nt-badge--sm nt-badge--success nt-profile-menu__subscription">Pro plan<\/span>/);
  assert.match(signedIn, /data-nt-header-action="host.logout"/);

  for (const state of ['unavailable', 'expired']) {
    const html = render({ state, message: state === 'expired' ? 'Your session ended. Sign in again.' : 'Account service is not reachable right now.', items: [{ kind: 'link', id: 'relogin', label: 'Sign in', href: '/login' }] });
    assert.match(html, new RegExp(`<p class="nt-header__session-message" data-nt-session-state="${state}">`), state);
    assert.match(html, /<svg class="nt-header__icon"[^>]*><path d="M12 3 2 20h20z"/, `${state} uses an icon and text, not color alone`);
    assert.doesNotMatch(html, /nt-profile-menu__name/, `${state} shows no identity`);
  }
});

test('regions can be disabled or replaced by slot outlets; region-aware headers omit an empty drawer', () => {
  const html = ntRenderHeader(ntCreateHeaderConfig(
    { regions: { navigation: false } },
    {
      account: { state: 'guest', items: [] },
      slots: { outlets: { brand: 'replace', search: 'append', actions: 'append', account: 'replace' } },
    },
  ));
  assert.doesNotMatch(html, /class="nt-header__nav"/);
  assert.doesNotMatch(html, /class="nt-header__brand"/);
  assert.doesNotMatch(html, /nt-header-account-trigger/);
  for (const region of ['brand', 'search', 'actions', 'account']) assert.match(html, new RegExp(`data-nt-header-slot="${region}"`), region);
  assert.doesNotMatch(html, /<aside/, 'nothing for the drawer, so no drawer or menu button');
  assert.doesNotMatch(html, /nt-header__mobile-trigger/);
});

test('legacy configurations render exactly as before (no variant class, drawer always present)', () => {
  const labels = { primaryNavigation: 'Primary', mobileNavigation: 'Mobile', openNavigation: 'Open', closeNavigation: 'Close', account: 'Account', accountLoading: 'Loading' };
  const html = ntRenderHeader({ id: 'legacy', brand: { label: 'Neetechs', href: '/' }, navigation: [], labels });
  assert.match(html, /^<header class="nt-header" id="legacy" data-nt-header>/);
  assert.match(html, /<aside class="nt-mobile-nav nt-mobile-nav--drawer" id="legacy-mobile"/);
  assert.doesNotMatch(html, /nt-header__center|data-nt-header-slot/);
});

test('long labels and RTL are passed through escaped', () => {
  const long = 'إعدادات الحساب والمنتجات الرقمية المتقدمة للمؤسسات'.repeat(2);
  const html = ntRenderHeader(ntCreateHeaderConfig({ direction: 'rtl', branding: { name: '<b>تطبيقي</b>' } }, { navigation: [{ kind: 'link', id: 'x', label: long, href: '/x' }] }));
  assert.match(html, /id="nt-header" dir="rtl" data-nt-header/);
  assert.match(html, /&lt;b&gt;تطبيقي&lt;\/b&gt;/);
  assert.ok(html.includes(long));
});
