// Every choice is a URL parameter, so any combination can be linked, tested and photographed.
import {
  NT_FOOTER_VARIANTS, NT_HEADER_VARIANTS, NT_SHELL_LAYOUTS, NT_SIDEBAR_VARIANTS,
  ntCreateHeaderConfig, ntCreateLanguageMenu, ntFooterNavigationRegions, ntMountAppShell, ntMountLanguageSelector, ntSidebarNavigationRegions,
} from '/dist/index.js';
import { ntCreateNavigation } from '/dist/navigation/index.js';

const VIEWS = ['dashboard', 'list', 'form', 'components', 'states', 'public', 'auth'];
const OPTIONS = {
  view: VIEWS,
  theme: ['dark', 'light', 'high-contrast'],
  accent: ['purple', 'orange', 'blue', 'green', 'neutral'],
  density: ['comfortable', 'compact', 'spacious'],
  dir: ['ltr', 'rtl'],
  motion: ['full', 'reduced'],
  layout: Object.keys(NT_SHELL_LAYOUTS),
  header: [...Object.keys(NT_HEADER_VARIANTS), 'none'],
  sidebar: [...Object.keys(NT_SIDEBAR_VARIANTS), 'none'],
  icons: ['auto', 'all', 'none'],
  menu: ['grouped', 'flat', 'accordion'],
  footer: Object.keys(NT_FOOTER_VARIANTS),
  slots: ['none', 'all'],
  preview: ['desktop', 'mobile'],
};
const params = new URLSearchParams(location.search);
const state = Object.fromEntries(Object.entries(OPTIONS).map(([key, values]) => [key, values.includes(params.get(key)) ? params.get(key) : values[0]]));
const isPublic = state.view === 'public' || state.view === 'auth';
if (isPublic) {
  if (!params.has('sidebar')) state.sidebar = 'none';
  if (!params.has('layout')) state.layout = state.view === 'auth' ? 'auth' : 'public';
  if (!params.has('header')) state.header = state.view === 'auth' ? 'auth' : 'public';
  if (!params.has('footer')) state.footer = state.view === 'auth' ? 'minimal' : 'marketing';
} else {
  if (!params.has('footer')) state.footer = 'workspace';
  if (!params.has('sidebar')) state.sidebar = 'collapsible';
}

const root = document.documentElement;
root.dataset.ntTheme = state.theme;
root.dataset.ntAccent = state.accent;
root.dataset.ntDensity = state.density;
if (state.theme === 'high-contrast') root.dataset.ntContrast = 'high';
if (state.motion === 'reduced') root.dataset.ntMotion = 'reduced';
root.dir = state.dir;
root.lang = state.dir === 'rtl' ? 'ar' : 'en';

const link = (view) => `/playground/index.html?${new URLSearchParams({ ...Object.fromEntries(params), view })}`;
const SECTIONS = [
  { kind: 'section', id: 'work', label: 'Work', children: [
    { id: 'dashboard', label: 'Overview', icon: 'dashboard', route: '/dashboard' },
    { id: 'list', label: 'Applications', icon: 'form', route: '/list', badge: { value: 12, label: '12 open' } },
    { id: 'documents', label: 'Documents', icon: 'file', children: [
      { id: 'cv', label: 'CV versions', route: '/documents/cv' },
      { id: 'letters', label: 'Cover letters', children: [{ id: 'drafts', label: 'Drafts', route: '/documents/letters/drafts' }, { id: 'sent', label: 'Sent', route: '/documents/letters/sent' }] },
    ] },
  ] },
  { kind: 'section', id: 'system', label: 'Library', children: [
    { id: 'form', label: 'Form', icon: 'edit', route: '/form' },
    { id: 'components', label: 'Components', icon: 'grid', route: '/components' },
    { id: 'states', label: 'States', icon: 'alert', children: [{ id: 'states-all', label: 'All states', route: '/states' }] },
    { id: 'agent', label: 'Local agent', icon: 'desktop', route: '/agent', badge: { value: 1, dot: true, tone: 'success', label: 'Connected' } },
    { id: 'locked', label: 'Reports', icon: 'chart', route: '/reports', disabled: true, tooltip: 'Needs the Pro plan' },
    { id: 'docs', label: 'Documentation', icon: 'help', href: 'https://example.com/docs', target: '_blank' },
  ] },
];
const FLAT = SECTIONS.flatMap((section) => section.children).filter((item) => !item.children);

const sidebar = state.sidebar === 'none' ? null : {
  variant: state.sidebar,
  branding: { name: 'Apply', subtitle: 'Neetechs', homeRoute: '/dashboard' },
  labels: { navigation: 'Workspace' },
  iconMode: state.icons,
  accordion: state.menu === 'accordion',
  resizable: true,
  filter: { label: 'Filter menu', emptyLabel: 'No menu entry matches.' },
  footnote: 'Version 2.4.0',
  menus: state.menu === 'flat' ? FLAT : SECTIONS,
};
const footer = {
  variant: state.footer,
  branding: { name: 'Neetechs', tagline: 'Tools that finish the paperwork for you.' },
  copyright: { holder: 'Neetechs', year: 2026 },
  menus: [
    { kind: 'section', id: 'f-products', label: 'Products', children: [{ id: 'f-apply', label: 'Apply', route: '/apply' }, { id: 'f-billing', label: 'Billing', route: '/billing' }, { id: 'f-vault', label: 'Vault', route: '/vault' }] },
    { kind: 'section', id: 'f-help', label: 'Help', children: [{ id: 'f-docs', label: 'Documentation', route: '/docs' }, { id: 'f-status', label: 'Service status', route: '/status' }] },
  ],
  legalMenus: [{ id: 'privacy', label: 'Privacy', route: '/privacy' }, { id: 'terms', label: 'Terms', route: '/terms' }],
};
const engine = ntCreateNavigation({ regions: { ...ntSidebarNavigationRegions(sidebar ?? {}), ...ntFooterNavigationRegions(footer) }, path: `/${state.view}` });
engine.setRoute(`/${state.view}`);
engine.setRouter({ navigate: (route) => { const view = route.slice(1); if (VIEWS.includes(view)) location.href = link(view); else engine.setRoute(route); return true; } });

const LANGUAGES = [['en', 'English', 'English'], ['sv', 'Svenska', 'Swedish'], ['ar', 'العربية', 'Arabic'], ['de', 'Deutsch', 'German'], ['es', 'Español', 'Spanish'], ['fr', 'Français', 'French'], ['pl', 'Polski', 'Polish'], ['so', 'Soomaali', 'Somali'], ['tr', 'Türkçe', 'Turkish'], ['uk', 'Українська', 'Ukrainian']];
const language = ntCreateLanguageMenu({ current: state.dir === 'rtl' ? 'ar' : 'en', languages: LANGUAGES.map(([code, nativeName, name]) => ({ code, nativeName, name })), filter: { label: 'Find a language', emptyLabel: 'No language matches.' } });
const nav = (id, label, href = `#${id}`) => ({ kind: 'link', id, label, href });
const header = state.header === 'none' ? null : ntCreateHeaderConfig({ variant: state.header, branding: { name: 'Apply', homeRoute: '/' } }, {
  navigation: isPublic
    ? [{ kind: 'group', id: 'products', label: 'Products', children: [nav('apply', 'Apply'), nav('billing', 'Billing'), nav('vault', 'Vault')] }, nav('pricing', 'Pricing'), nav('customers', 'Customers'), nav('developers', 'Developers'), nav('support', 'Support')]
    : [nav('jobs', 'Find work'), nav('templates', 'Templates'), nav('integrations', 'Integrations'), nav('support', 'Support')],
  account: isPublic
    ? { state: 'guest', items: [{ kind: 'action', id: 'login', label: 'Sign in', action: 'login' }, { kind: 'action', id: 'register', label: 'Create account', action: 'register' }] }
    : { state: 'authenticated', identity: { name: 'Sara Lindqvist', email: 'sara@example.com' }, items: [{ kind: 'action', id: 'profile', label: 'Profile', action: 'profile' }, { kind: 'action', id: 'logout', label: 'Sign out', action: 'logout' }] },
  search: { kind: 'action', label: 'Search', action: 'search', shortcut: 'Ctrl K' },
  language,
  appearance: { label: 'Theme', selectedId: state.theme, choices: OPTIONS.theme.map((id) => ({ id, label: { dark: 'Dark', light: 'Light', 'high-contrast': 'High contrast' }[id], action: 'theme' })) },
  notifications: isPublic ? undefined : { label: 'Notifications', accessibleLabel: 'Notifications, 2 unread', unreadCount: 2, emptyLabel: 'Nothing new', items: [{ kind: 'action', id: 'n1', label: 'Interview invitation from Nordvik AB', action: 'open' }] },
});

const badge = (tone, text) => `<span class="nt-badge nt-badge--${tone}">${text}</span>`;
const field = (label, control, hint = '') => `<label class="nt-field"><span class="nt-field__label">${label}</span>${control}${hint ? `<span class="nt-field__error">${hint}</span>` : ''}</label>`;
const pageHeader = (title, description, actions = '') => `<header class="nt-page-header nt-template__header"><div class="nt-page-header__main"><h1 class="nt-page-header__title">${title}</h1><p class="nt-page-header__description">${description}</p></div>${actions ? `<div class="nt-page-header__actions">${actions}</div>` : ''}</header>`;
const ROWS = [['Warehouse planner', 'Nordvik AB', 'success', 'Interview', '18 Dec'], ['Payroll specialist', 'Sample Logistics', 'info', 'Sent', '16 Dec'], ['Store manager', 'Example Trading', 'warning', 'Needs answer', '15 Dec'], ['Data analyst', 'Harbour Labs', 'neutral', 'Draft', '12 Dec'], ['Service technician', 'Kullen Energi', 'danger', 'Rejected', '9 Dec']];
const table = () => `<div class="nt-table-container"><table class="nt-table"><thead><tr><th scope="col">Position</th><th scope="col">Employer</th><th scope="col">Status</th><th scope="col">Updated</th></tr></thead><tbody>${ROWS.map(([job, employer, tone, status, date]) => `<tr><th scope="row">${job}</th><td>${employer}</td><td>${badge(tone, status)}</td><td>${date}</td></tr>`).join('')}</tbody></table></div>`;
const stat = (label, value, hint, delta = '') => `<div class="nt-stat"><span class="nt-stat__label">${label}</span><div class="nt-stat__row"><span class="nt-stat__value">${value}</span>${delta}</div><p class="nt-stat__hint">${hint}</p></div>`;

const PAGES = {
  dashboard: () => `<div class="nt-template nt-template--dashboard">${pageHeader('Overview', 'Two applications need an answer from you this week.', '<button class="nt-button nt-button--secondary" type="button">Export</button><button class="nt-button nt-button--primary" type="button">New application</button>')}
    <div class="nt-stat-grid" role="group" aria-label="Key figures">${stat('Sent this month', '34', '8 more than November', '<span class="nt-stat__delta nt-stat__delta--positive">+31%</span>')}${stat('Replies', '11', '32% reply rate')}${stat('Interviews', '3', 'Next on 7 January')}${stat('Needs answer', '2', 'Oldest waits 6 days')}</div>
    <div class="nt-template__body nt-template__body--aside"><section class="nt-template__panel" aria-labelledby="recent"><h2 class="nt-template__panel-title" id="recent">Recent applications</h2>${table()}</section>
    <aside class="nt-template__aside" aria-labelledby="attention"><section class="nt-template__panel"><h2 class="nt-template__panel-title" id="attention">Needs your answer</h2><ul class="nt-record-list nt-record-list--divided"><li><div class="nt-record"><span class="nt-record__main"><span class="nt-record__title">Salary expectation</span><span class="nt-record__meta">Store manager, Example Trading</span></span></div></li><li><div class="nt-record"><span class="nt-record__main"><span class="nt-record__title">Earliest start date</span><span class="nt-record__meta">Payroll specialist, Sample Logistics</span></span></div></li></ul><button class="nt-button nt-button--secondary" type="button">Answer both</button></section></aside></div></div>`,
  list: () => `<div class="nt-template nt-template--list">${pageHeader('Applications', 'Everything you have drafted or sent.', '<button class="nt-button nt-button--primary" type="button">New application</button>')}
    <div class="nt-template__toolbar pg-row">${field('Search', '<input class="nt-input" type="search" placeholder="Position or employer">')}${field('Status', '<select class="nt-select"><option>All</option><option>Sent</option><option>Interview</option></select>')}</div>${table()}
    <div class="nt-template__footer"><nav class="nt-pagination" aria-label="Pages"><span class="nt-pagination__summary">1 to 5 of 34</span><span class="nt-pagination__list"><button class="nt-pagination__button" type="button" disabled>Previous</button><button class="nt-pagination__button" type="button" aria-current="page">1</button><button class="nt-pagination__button" type="button">2</button><button class="nt-pagination__button" type="button">Next</button></span></nav></div></div>`,
  form: () => `<form class="nt-template nt-template--form" onsubmit="return false">${pageHeader('Your details', 'Used to fill in forms. You review every form before it is sent.')}
    <div class="nt-template__main nt-form"><div class="nt-form__section"><h2 class="nt-form__section-title">Contact</h2><div class="nt-form__row nt-form__row--2">${field('Full name', '<input class="nt-input" type="text" value="Sara Lindqvist" autocomplete="off">')}${field('Email', '<input class="nt-input" type="email" value="sara@example.com" autocomplete="off">')}</div>${field('Phone', '<input class="nt-input" type="tel" aria-invalid="true" value="070" autocomplete="off">', 'Enter the full number, for example 070 123 45 67.')}</div>
    <div class="nt-form__section"><h2 class="nt-form__section-title">Preferences</h2>${field('Work type', '<select class="nt-select"><option>Full time</option><option>Part time</option></select>')}${field('About you', '<textarea class="nt-textarea" rows="4">Eight years in payroll and scheduling.</textarea>')}</div></div>
    <footer class="nt-template__footer"><div class="nt-form__actions"><button class="nt-button nt-button--ghost" type="button">Cancel</button><button class="nt-button nt-button--primary" type="submit">Save details</button></div></footer></form>`,
  components: () => `<div class="nt-template">${pageHeader('Components', 'The parts every application shares.')}
    <section class="nt-template__panel" aria-labelledby="c-buttons"><h2 class="nt-template__panel-title" id="c-buttons">Buttons</h2><div class="pg-row">${['primary', 'secondary', 'ghost', 'danger'].map((v) => `<button class="nt-button nt-button--${v}" type="button">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}<button class="nt-button nt-button--primary" type="button" disabled>Disabled</button></div><div class="pg-row">${['sm', 'md', 'lg'].map((v) => `<button class="nt-button nt-button--primary nt-button--${v}" type="button">Size ${v}</button>`).join('')}</div></section>
    <section class="nt-template__panel" aria-labelledby="c-status"><h2 class="nt-template__panel-title" id="c-status">Status</h2><div class="pg-row">${['neutral', 'info', 'success', 'warning', 'danger'].map((t) => badge(t, t[0].toUpperCase() + t.slice(1))).join('')}</div>${['info', 'success', 'warning', 'danger'].map((t) => `<div class="nt-alert nt-alert--${t}" role="note"><div class="nt-alert__body"><p class="nt-alert__title">${{ info: 'A new version is ready', success: 'Application sent', warning: 'Your session ends soon', danger: 'The form could not be sent' }[t]}</p><p class="nt-alert__description">${{ info: 'Restart the agent to update.', success: 'Nordvik AB received it at 09:14.', warning: 'Save your answers within five minutes.', danger: 'The employer’s page did not respond. Try again.' }[t]}</p></div></div>`).join('')}</section>
    <section class="nt-template__panel" aria-labelledby="c-language"><h2 class="nt-template__panel-title" id="c-language">Language selector</h2><div id="language-standalone"></div></section>
    <section class="nt-template__panel" aria-labelledby="c-facts"><h2 class="nt-template__panel-title" id="c-facts">Facts</h2><dl class="nt-description-list"><div class="nt-description-list__item"><dt class="nt-description-list__term">Employer</dt><dd class="nt-description-list__details">Nordvik AB</dd></div><div class="nt-description-list__item"><dt class="nt-description-list__term">Reference</dt><dd class="nt-description-list__details nt-description-list__details--numeric">2026-1184</dd></div><div class="nt-description-list__item"><dt class="nt-description-list__term">Closes</dt><dd class="nt-description-list__details">31 December</dd></div></dl></section></div>`,
  states: () => `<div class="nt-template">${pageHeader('States', 'Loading, empty and failed content.')}<div class="nt-template__grid">
    <div class="nt-content-state" aria-busy="true" role="status"><span class="nt-content-state__spinner" aria-hidden="true"></span><h2 class="nt-content-state__title">Loading applications</h2></div>
    <div class="nt-content-state"><h2 class="nt-content-state__title">No applications yet</h2><p class="nt-content-state__description">Paste a link to a form and Apply fills it in for you.</p><button class="nt-button nt-button--primary" type="button">Add a link</button></div>
    <div class="nt-content-state" role="alert"><h2 class="nt-content-state__title">Applications could not be loaded</h2><p class="nt-content-state__description">Check your connection and try again.</p><button class="nt-button nt-button--secondary" type="button">Try again</button></div></div></div>`,
  public: () => `<div class="nt-template">${pageHeader('Paste a link. Get a finished form.', 'Apply reads the form, fills in what it knows and asks you for the rest. Nothing is sent until you approve it.', '<button class="nt-button nt-button--primary nt-button--lg" type="button">Start free</button>')}<div class="nt-template__panel">${table()}</div></div>`,
  auth: () => `<form class="nt-template nt-template__panel" onsubmit="return false"><h1 class="nt-page-header__title">Sign in</h1>${field('Email', '<input class="nt-input" type="email" autocomplete="off">')}${field('Password', '<input class="nt-input" type="password" autocomplete="off">')}<button class="nt-button nt-button--primary" type="submit">Sign in</button></form>`,
};

const controls = `<form class="pg-controls" aria-label="Playground controls">${Object.entries(OPTIONS).map(([key, values]) => `<label>${key[0].toUpperCase() + key.slice(1)}<select class="nt-select" name="${key}">${values.map((value) => `<option${value === state[key] ? ' selected' : ''}>${value}</option>`).join('')}</select></label>`).join('')}</form>`;
const allSlots = state.slots === 'all';
const shell = ntMountAppShell(document.querySelector('#app'), engine, {
  layout: state.layout, header, sidebar, footer,
  slots: { banner: !params.has('bare'), toolbar: allSlots, secondary: allSlots, aside: allSlots, status: allSlots },
}, {
  header: { onAction: ({ id, action }) => { if (action === 'theme' || action === 'language') { params.set(action === 'theme' ? 'theme' : 'dir', action === 'theme' ? id : id === 'ar' ? 'rtl' : 'ltr'); location.search = params; } } },
  sidebar: { storage: localStorage },
});
const slot = (name) => document.querySelector(`[data-nt-shell-slot="${name}"]`);
if (slot('banner')) slot('banner').innerHTML = controls;
if (allSlots) {
  slot('toolbar').innerHTML = '<nav class="nt-breadcrumb" aria-label="Breadcrumb"><ol class="nt-breadcrumb__list"><li class="nt-breadcrumb__item"><a class="nt-breadcrumb__link" href="#work">Work</a></li><li class="nt-breadcrumb__item" aria-current="page">Overview</li></ol></nav><button class="nt-button nt-button--secondary nt-button--sm" type="button">Share</button>';
  slot('secondary').innerHTML = '<p>Section navigation</p>';
  slot('aside').innerHTML = '<p>Contextual panel</p>';
  slot('status').textContent = 'Agent connected. Last sync 09:14.';
}
slot('content').innerHTML = state.preview === 'mobile'
  ? `<div class="pg-page"><iframe class="pg-frame" title="Mobile preview" src="/playground/index.html?${new URLSearchParams({ ...Object.fromEntries(params), preview: 'desktop', bare: '' })}"></iframe></div>`
  : `<div class="pg-page">${PAGES[state.view]()}</div>`;
const standalone = document.querySelector('#language-standalone');
if (standalone) ntMountLanguageSelector(standalone, language, { id: 'standalone-language' });
document.querySelector('.pg-controls')?.addEventListener('change', (event) => { params.set(event.target.name, event.target.value); location.search = params; });
window.playground = { shell, engine, state };
