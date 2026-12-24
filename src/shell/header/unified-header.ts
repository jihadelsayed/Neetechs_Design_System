import type {
  NtHeaderAccount,
  NtHeaderBadge,
  NtHeaderBrand,
  NtHeaderChoice,
  NtHeaderChoiceMenu,
  NtHeaderConfig,
  NtHeaderEntry,
  NtHeaderGroup,
  NtHeaderIdentity,
  NtHeaderLabels,
  NtHeaderNavItem,
  NtHeaderRegion,
  NtHeaderSearch,
} from './unified-header.types.js';
import { ntRenderHeaderIcon } from './unified-header.icons.js';
import { ntEscapeHtml, ntSafeUrl } from '../../utils/html.js';

const escapeHtml = ntEscapeHtml;
const safeUrl = ntSafeUrl;

const VARIANTS = new Set(['dashboard', 'public', 'minimal', 'auth', 'transparent', 'compact', 'custom']);
const LOGO_THEMES = ['light', 'dark', 'high-contrast'] as const;
const LOGO_SIZES = new Set(['sm', 'md', 'lg', 'xl']);
const SUBSCRIPTION_TONES = new Set(['neutral', 'success', 'warning', 'danger']);

function badge(value: NtHeaderBadge | undefined): string {
  if (!value) return '';
  const raw = value.value;
  const text = typeof raw === 'number' ? (Number.isSafeInteger(raw) && raw >= 0 ? (raw > 99 ? '99+' : String(raw)) : '') : String(raw).trim().slice(0, 12);
  if (!text) return '';
  const spoken = value.label?.trim() || String(raw);
  return `<span class="nt-badge nt-badge--sm nt-header__badge"><span aria-hidden="true">${escapeHtml(text)}</span><span class="nt-sr-only">${escapeHtml(spoken)}</span></span>`;
}

function entry(item: NtHeaderEntry, css: string, descriptionClass?: string, newTabLabel?: string): string {
  const id = ` data-nt-header-item="${escapeHtml(item.id)}"`;
  const newTab = item.kind === 'link' && item.newTab;
  const label = `${ntRenderHeaderIcon(item.icon)}<span class="nt-header__entry-label">${escapeHtml(item.label)}</span>` + (item.description && descriptionClass ? `<span class="${descriptionClass}">${escapeHtml(item.description)}</span>` : '')
    + badge(item.badge) + (newTab && newTabLabel ? `<span class="nt-sr-only"> (${escapeHtml(newTabLabel)})</span>` : '');
  const selected = item.kind === 'link' && item.current ? ' aria-current="page"' : '';
  const href = item.kind === 'link' ? safeUrl(item.href) : null;
  if (item.disabled || (item.kind === 'link' && !href)) return `<button type="button" class="${css}"${id}${selected} disabled aria-disabled="true">${label}</button>`;
  if (item.kind === 'link') return `<a class="${css}"${id} href="${escapeHtml(href!)}"${item.internal && !newTab ? ' data-nt-header-internal' : ''}${newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}${selected}>${label}</a>`;
  return `<button type="button" class="${css}${item.danger && css === 'nt-profile-menu__item' ? ' nt-profile-menu__item--danger' : ''}"${id} data-nt-header-action="${escapeHtml(item.action)}">${label}</button>`;
}

function groupIsCurrent(item: NtHeaderGroup): boolean {
  const current = (child: NtHeaderEntry): boolean => child.kind === 'link' && Boolean(child.current);
  return Boolean(item.current) || item.children.some(current) || (item.sections ?? []).some((section) => section.children.some(current));
}

function panelSections(item: NtHeaderGroup, id: string, newTab: string | undefined): string {
  return (item.sections ?? []).filter((section) => section.children.length > 0).map((section, index) => {
    const headingId = `${id}-section-${index}`;
    return `<div class="nt-header__panel-section" role="group" aria-labelledby="${headingId}"><span class="nt-header__panel-heading" id="${headingId}">${escapeHtml(section.label)}</span><ul class="nt-navbar__panel-list">${section.children.map((child) => `<li>${entry(child, 'nt-navbar__panel-link', 'nt-navbar__panel-description', newTab)}</li>`).join('')}</ul></div>`;
  }).join('');
}

function desktopItem(item: NtHeaderNavItem, id: string, newTab: string | undefined): string {
  if (item.kind !== 'group') return `<li class="nt-navbar__item">${entry(item, 'nt-navbar__link', undefined, newTab)}</li>`;
  return `<li class="nt-navbar__item${groupIsCurrent(item) ? ' nt-navbar__item--active' : ''}"><button class="nt-navbar__trigger" type="button" id="${id}-trigger" aria-expanded="false" aria-controls="${id}-panel"${item.disabled ? ' disabled aria-disabled="true"' : ''}>${ntRenderHeaderIcon(item.icon)}<span class="nt-header__entry-label">${escapeHtml(item.label)}</span>${badge(item.badge)}<span class="nt-navbar__chevron" aria-hidden="true"></span></button><div class="nt-navbar__panel" id="${id}-panel" hidden><ul class="nt-navbar__panel-list">${item.children.map((child) => `<li>${entry(child, 'nt-navbar__panel-link', 'nt-navbar__panel-description', newTab)}</li>`).join('')}</ul>${panelSections(item, id, newTab)}</div></li>`;
}

function barItems(config: NtHeaderConfig): readonly NtHeaderNavItem[] {
  return config.slots?.workspace ? [config.slots.workspace, ...config.navigation] : config.navigation;
}

/**
 * "More" menu for entries that do not fit, added by the controller (server
 * markup never carries the duplicates). It holds a copy of every entry;
 * the controller keeps only the copies of the entries it hides.
 */
export function ntRenderHeaderOverflow(config: NtHeaderConfig): string {
  const { id } = config;
  const items = barItems(config);
  const label = config.labels.more ?? 'More';
  const newTab = config.labels.newTab;
  if (items.length < 2) return '';
  const link = (item: NtHeaderEntry): string => `<li>${entry(item, 'nt-navbar__panel-link', undefined, newTab)}</li>`;
  const copies = items.map((item, index) => {
    const heading = `${id}-more-${index}`;
    const body = item.kind === 'group'
      ? `<span class="nt-header__panel-heading" id="${heading}">${escapeHtml(item.label)}</span><ul class="nt-navbar__panel-list" aria-labelledby="${heading}">${[...item.children, ...(item.sections ?? []).flatMap((section) => section.children)].map(link).join('')}</ul>`
      : `<ul class="nt-navbar__panel-list">${link(item)}</ul>`;
    return `<div class="nt-navbar__more-entry" data-nt-more-entry="${index}">${body}</div>`;
  }).join('');
  return `<li class="nt-navbar__item nt-navbar__item--more" data-nt-more hidden><button class="nt-navbar__trigger" type="button" id="${id}-more-trigger" aria-expanded="false" aria-controls="${id}-more-panel"><span class="nt-header__entry-label">${escapeHtml(label)}</span><span class="nt-navbar__chevron" aria-hidden="true"></span></button><div class="nt-navbar__panel" id="${id}-more-panel" data-align="end" hidden>${copies}</div></li>`;
}

function mobileGroup(item: NtHeaderGroup, newTab?: string): string {
  if (item.disabled) return '';
  const sections = (item.sections ?? []).filter((section) => section.children.length > 0).map((section) => `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(`${item.label}: ${section.label}`)}"><div class="nt-mobile-nav__section-label" aria-hidden="true">${escapeHtml(section.label)}</div>${section.children.map((child) => entry(child, 'nt-mobile-nav__item', undefined, newTab)).join('')}</div>`).join('');
  return `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(item.label)}"><div class="nt-mobile-nav__section-label" aria-hidden="true">${escapeHtml(item.label)}</div>${item.children.map((child) => entry(child, 'nt-mobile-nav__item', undefined, newTab)).join('')}</div>${sections}`;
}

function avatar(identity: NtHeaderIdentity | undefined): string {
  const name = identity?.name.trim() ?? '';
  const initials = name.split(/\s+/u).slice(0, 2).map((part) => Array.from(part)[0] ?? '').join('').toUpperCase() || '?';
  const fallback = safeUrl(identity?.fallbackAvatarUrl);
  const src = safeUrl(identity?.avatarUrl) ?? fallback;
  return `<span class="nt-avatar nt-avatar--sm" aria-hidden="true"><span class="nt-avatar__fallback">${escapeHtml(initials)}</span>${src ? `<img class="nt-avatar__image" src="${escapeHtml(src)}" alt="" decoding="async"${fallback && fallback !== src ? ` data-nt-header-avatar-fallback="${escapeHtml(fallback)}"` : ''}>` : ''}</span>`;
}

export function ntRenderHeaderDisclosure(id: string, label: string, buttonContent: string, panelContent: string): string {
  return `<div class="nt-dropdown"><button type="button" class="nt-header__account" id="${id}-trigger" data-nt-header-disclosure aria-label="${escapeHtml(label)}" aria-expanded="false" aria-controls="${id}-panel">${buttonContent}<span class="nt-header__account-chevron" aria-hidden="true"></span></button><div class="nt-dropdown__content nt-profile-menu" id="${id}-panel" data-align="end" hidden>${panelContent}</div></div>`;
}

const disclosure = ntRenderHeaderDisclosure;

function choiceBody(choice: NtHeaderChoice): string {
  if (!choice.code && !choice.description && !choice.lang) return escapeHtml(choice.label);
  const lang = choice.lang && /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(choice.lang) ? ` lang="${choice.lang}"` : '';
  return `<span class="nt-header__choice"><span class="nt-header__choice-label"${lang}>${escapeHtml(choice.label)}</span>${choice.description ? `<span class="nt-header__choice-description">${escapeHtml(choice.description)}</span>` : ''}</span>${choice.code ? `<span class="nt-header__choice-code" aria-hidden="true">${escapeHtml(choice.code)}</span>` : ''}`;
}

export function ntRenderHeaderChoices(menu: NtHeaderChoiceMenu, id: string, css = 'nt-profile-menu__item'): string {
  const filter = menu.filter
    ? `<div class="nt-header__choice-filter"><label class="nt-sr-only" for="${id}-filter">${escapeHtml(menu.filter.label)}</label><input class="nt-input" id="${id}-filter" type="search" autocomplete="off" placeholder="${escapeHtml(menu.filter.label)}" data-nt-choice-filter></div>`
    : '';
  const empty = menu.filter ? `<p class="nt-header__choice-empty" role="status" data-nt-choice-empty hidden>${escapeHtml(menu.filter.emptyLabel)}</p>` : '';
  return filter + menu.choices.map((choice) => {
    const selected = choice.id === menu.selectedId;
    const data = `data-nt-header-item="${escapeHtml(choice.id)}" data-nt-header-action="${escapeHtml(choice.action)}"${menu.filter ? ` data-nt-choice-text="${escapeHtml([choice.label, choice.description, choice.code].filter(Boolean).join(' ').toLowerCase())}"` : ''}`;
    const href = choice.disabled ? null : safeUrl(choice.href);
    if (href) return `<a class="${css}" href="${escapeHtml(href)}" ${data}${choice.lang && /^[A-Za-z0-9-]+$/.test(choice.lang) ? ` hreflang="${choice.lang}"` : ''}${selected ? ' aria-current="true"' : ''}>${choiceBody(choice)}</a>`;
    return `<button type="button" class="${css}" ${data} aria-pressed="${selected}"${choice.disabled ? ' disabled aria-disabled="true"' : ''}>${choiceBody(choice)}</button>`;
  }).join('') + empty;
}

/** Control content and accessible name: the menu label, or the selected choice when asked. */
export function ntHeaderChoiceControl(menu: NtHeaderChoiceMenu): { readonly name: string; readonly content: string } {
  const selected = menu.showSelected ? menu.choices.find((choice) => choice.id === menu.selectedId) : undefined;
  if (!selected) return { name: menu.label, content: `<span class="nt-header__control-label">${escapeHtml(menu.label)}</span>` };
  return {
    name: `${menu.label}: ${selected.label}${selected.code ? ` (${selected.code})` : ''}`,
    content: `<span class="nt-header__control-label">${escapeHtml(selected.label)}</span>${selected.code ? `<span class="nt-header__control-code">${escapeHtml(selected.code)}</span>` : ''}`,
  };
}

function dimension(value: number | undefined, name: string): string {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 2000 ? ` ${name}="${Math.round(value)}"` : '';
}

/** Logo markup; per-theme variants render one image per theme, shown by the active theme. */
function logo(brand: NtHeaderBrand): string {
  if (brand.display === 'text') return '';
  const base = safeUrl(brand.logoUrl);
  const size = dimension(brand.logoWidth, 'width') + dimension(brand.logoHeight, 'height');
  const variants = brand.logoVariants;
  if (variants && LOGO_THEMES.some((theme) => safeUrl(variants[theme]))) {
    const sources = LOGO_THEMES.map((theme) => [theme, safeUrl(variants[theme]) ?? base] as const);
    if (sources.every(([, src]) => src)) {
      return sources.map(([theme, src]) => `<img class="nt-header__logo nt-header__logo--themed" data-nt-logo-theme="${theme}" src="${escapeHtml(src!)}" alt=""${size}>`).join('');
    }
  }
  if (base) return `<img class="nt-header__logo" src="${escapeHtml(base)}" alt=""${size}>`;
  return brand.monogram ? '<span class="nt-brand-mark" aria-hidden="true">N</span>' : '';
}

function slot(region: NtHeaderRegion): string {
  return `<div class="nt-header__slot" data-nt-header-slot="${region}"></div>`;
}

function search(config: NtHeaderSearch, id: string): string {
  if (config.kind === 'action') {
    return `<button type="button" class="nt-header__search" data-nt-header-item="${id}-search" data-nt-header-action="${escapeHtml(config.action)}">${ntRenderHeaderIcon('search')}<span class="nt-header__search-label">${escapeHtml(config.label)}</span>${config.shortcut ? `<kbd class="nt-header__search-kbd" aria-hidden="true">${escapeHtml(config.shortcut)}</kbd>` : ''}</button>`;
  }
  const action = safeUrl(config.href);
  if (!action) return '';
  const name = config.param && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(config.param) ? config.param : 'q';
  return `<form class="nt-header__search nt-header__search--form" role="search" action="${escapeHtml(action)}" method="get"><label class="nt-sr-only" for="${id}-search-input">${escapeHtml(config.label)}</label>${ntRenderHeaderIcon('search')}<input class="nt-header__search-input" id="${id}-search-input" type="search" name="${name}"${config.placeholder ? ` placeholder="${escapeHtml(config.placeholder)}"` : ''}${config.value ? ` value="${escapeHtml(config.value)}"` : ''} autocomplete="off"></form>`;
}

function profileHeader(identity: NtHeaderIdentity): string {
  const tone = identity.subscription?.tone && SUBSCRIPTION_TONES.has(identity.subscription.tone) ? identity.subscription.tone : 'neutral';
  const subscription = identity.subscription?.label.trim() ? `<span class="nt-badge nt-badge--sm nt-badge--${tone} nt-profile-menu__subscription">${escapeHtml(identity.subscription.label)}</span>` : '';
  return `<div class="nt-profile-menu__header"><div class="nt-profile-menu__identity"><span class="nt-profile-menu__name">${escapeHtml(identity.name)}</span>${identity.email ? `<span class="nt-profile-menu__email">${escapeHtml(identity.email)}</span>` : ''}${identity.detail ? `<span class="nt-profile-menu__detail">${escapeHtml(identity.detail)}</span>` : ''}${subscription}</div></div>`;
}

function accountControl(account: NtHeaderAccount | undefined, id: string, labels: NtHeaderLabels): string {
  if (!account) return '';
  if (account.state === 'loading') return `<span class="nt-skeleton nt-skeleton--button" role="status" aria-label="${escapeHtml(labels.accountLoading)}"></span>`;
  if (account.state === 'unavailable' || account.state === 'expired') {
    const items = account.items.map((item) => entry(item, 'nt-profile-menu__item')).join('');
    return disclosure(`${id}-account`, `${labels.account}: ${account.message}`, `${ntRenderHeaderIcon('alert')}<span class="nt-header__account-name">${escapeHtml(labels.account)}</span>`,
      `<p class="nt-header__session-message" data-nt-session-state="${account.state}">${escapeHtml(account.message)}</p>${items ? `<div class="nt-profile-menu__section">${items}</div>` : ''}`);
  }
  const identity = account.state === 'authenticated' ? account.identity : undefined;
  const accountItems = account.items.map((item) => entry(item, 'nt-profile-menu__item')).join('');
  return disclosure(`${id}-account`, identity ? `${labels.account}: ${identity.name}` : labels.account, `${identity ? avatar(identity) : ntRenderHeaderIcon('account')}<span class="nt-header__account-name">${escapeHtml(identity?.name ?? labels.account)}</span>`, `${identity ? profileHeader(identity) : ''}<div class="nt-profile-menu__section">${accountItems}</div>`);
}

function mobileAccountSection(account: NtHeaderAccount | undefined, labels: NtHeaderLabels): string {
  if (!account || account.state === 'loading') return '';
  if (account.state === 'unavailable' || account.state === 'expired') {
    return `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(labels.account)}"><div class="nt-mobile-nav__section-label">${escapeHtml(labels.account)}</div><p class="nt-header__session-message" data-nt-session-state="${account.state}">${escapeHtml(account.message)}</p>${account.items.map((item) => entry(item, 'nt-mobile-nav__item')).join('')}</div>`;
  }
  const identity = account.state === 'authenticated' ? account.identity : undefined;
  return `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(labels.account)}"><div class="nt-mobile-nav__section-label">${escapeHtml(identity?.name ?? labels.account)}</div>${account.items.map((item) => entry(item, 'nt-mobile-nav__item')).join('')}</div>`;
}

/** Pure, deterministic SSR markup. Mounting behavior is a separate client step. */
export function ntRenderHeader(config: NtHeaderConfig): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(config.id)) throw new Error('ntRenderHeader: id must start with a letter and contain only letters, digits, underscores or hyphens.');
  const { id, brand, labels } = config;
  const on = (region: NtHeaderRegion): boolean => config.regions?.[region] !== false;
  const outlet = (region: NtHeaderRegion): 'append' | 'replace' | undefined => on(region) ? config.slots?.outlets?.[region] : undefined;
  const defaults = (region: NtHeaderRegion): boolean => on(region) && outlet(region) !== 'replace';
  const newTab = labels.newTab;
  const account = defaults('account') ? config.account : undefined;

  const logoMarkup = logo(brand);
  const brandHref = safeUrl(brand.href);
  const brandName = escapeHtml(brand.label) + (brand.appName ? ` ${escapeHtml(brand.appName)}` : '');
  const platform = brand.platformLabel?.trim() ? `<span class="nt-header__platform">${escapeHtml(brand.platformLabel)}</span>` : '';
  const brandText = brand.display === 'logo' && logoMarkup
    ? `<span class="nt-sr-only">${brandName}</span>`
    : `<span class="nt-header__title-group"><span class="nt-header__brand-name">${brandName}</span>${brand.subtitle ? `<span class="nt-header__subtitle">${escapeHtml(brand.subtitle)}</span>` : ''}${platform}</span>`;
  const brandContent = `${logoMarkup}${brandText}`;
  const brandClass = `nt-header__brand${brand.logoSize && LOGO_SIZES.has(brand.logoSize) && brand.logoSize !== 'md' ? ` nt-header__brand--logo-${brand.logoSize}` : ''}`;
  const brandMarkup = !defaults('brand') ? '' : brandHref ? `<a class="${brandClass}" data-nt-header-item="brand" href="${escapeHtml(brandHref)}"${brand.internal ? ' data-nt-header-internal' : ''}>${brandContent}</a>` : `<span class="${brandClass}">${brandContent}</span>`;

  const navigation = defaults('navigation') ? barItems(config) : [];
  const showActions = defaults('actions');
  const actionItems = showActions ? [...(config.actions ?? []), ...(config.slots?.contextualActions ?? [])] : [];
  const nav = navigation.map((item, index) => desktopItem(item, `${id}-nav-${index}`, newTab)).join('');
  const mobile = navigation.map((item) => item.kind === 'group' ? mobileGroup(item, newTab) : `<div class="nt-mobile-nav__section">${entry(item, 'nt-mobile-nav__item', undefined, newTab)}</div>`).join('');

  const accountMarkup = accountControl(account, id, labels);
  const choices = showActions ? ([['appearance', config.appearance], ['language', config.language]] as const) : [];
  const choiceMarkup = choices.map(([key, menu]) => menu ? disclosure(`${id}-${key}`, ntHeaderChoiceControl(menu).name, `${ntRenderHeaderIcon(key)}${ntHeaderChoiceControl(menu).content}`, `<div class="nt-profile-menu__section">${ntRenderHeaderChoices(menu, `${id}-${key}`)}</div>`) : '').join('');
  const notifications = showActions ? config.notifications : undefined;
  const unread = notifications?.unreadCount;
  const count = typeof unread === 'number' && Number.isSafeInteger(unread) && unread > 0 ? String(unread) : '';
  const notificationLabel = notifications?.accessibleLabel ?? (notifications ? `${notifications.label}${count ? ` (${count})` : ''}` : '');
  const countBadge = count ? `<span class="nt-header__notification-count" aria-hidden="true">${Number(count) > 99 ? '99+' : count}</span>` : '';
  const notificationPanel = notifications ? (notifications.items.length
    ? notifications.items.map(item => entry(item, 'nt-profile-menu__item')).join('')
    : `<p class="nt-header__notification-empty">${escapeHtml(notifications.emptyLabel)}</p>`) : '';
  const notificationMarkup = notifications ? disclosure(`${id}-notifications`, notificationLabel,
    `${ntRenderHeaderIcon('notifications')}<span class="nt-header__control-label">${escapeHtml(notifications.label)}</span>${countBadge}`, `<div class="nt-profile-menu__section">${notificationPanel}</div>`) : '';
  const mobileNotifications = notifications ? `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(notificationLabel)}"><div class="nt-mobile-nav__section-label" aria-hidden="true">${escapeHtml(notifications.label)}${countBadge}</div>${notifications.items.length ? notifications.items.map(item => entry(item, 'nt-mobile-nav__item')).join('') : notificationPanel}</div>` : '';
  const appSwitcher = showActions ? config.appSwitcher : undefined;
  const switcher = appSwitcher && !appSwitcher.disabled ? disclosure(`${id}-apps`, appSwitcher.label, `${ntRenderHeaderIcon('apps')}<span class="nt-header__control-label">${escapeHtml(appSwitcher.label)}</span>`, `<div class="nt-profile-menu__section">${appSwitcher.children.map((item) => entry(item, 'nt-profile-menu__item')).join('')}</div>`) : '';
  const help = showActions && config.help && !config.help.disabled ? config.help : undefined;
  const helpLabel = help ? (labels.help ?? help.label) : '';
  const helpMarkup = help ? disclosure(`${id}-help`, helpLabel, `${ntRenderHeaderIcon('help')}<span class="nt-header__control-label">${escapeHtml(helpLabel)}</span>`, `<div class="nt-profile-menu__section">${help.children.map((item) => entry(item, 'nt-profile-menu__item', undefined, newTab)).join('')}</div>`) : '';
  const settings = showActions ? config.settings : undefined;
  const settingsEntry = settings ? { ...settings, icon: settings.icon ?? ('settings' as const), ...(labels.settings ? { label: labels.settings } : {}) } : undefined;
  const settingsMarkup = settingsEntry ? entry(settingsEntry, 'nt-button nt-button--ghost nt-button--sm') : '';
  const actions = actionItems.map((item) => entry(item, 'nt-button nt-button--ghost nt-button--sm', undefined, newTab)).join('');
  const mobileChoices = choices.map(([key, menu]) => menu ? `<div class="nt-mobile-nav__section" role="group" aria-label="${escapeHtml(menu.label)}"><div class="nt-mobile-nav__section-label" aria-hidden="true">${escapeHtml(menu.label)}</div>${ntRenderHeaderChoices(menu, `${id}-mobile-${key}`, 'nt-mobile-nav__item')}</div>` : '').join('');
  const mobileSwitcher = appSwitcher ? mobileGroup(appSwitcher) : '';
  const mobileHelp = help ? mobileGroup({ ...help, label: helpLabel }, newTab) : '';
  const mobileActionItems = settingsEntry ? [...actionItems, settingsEntry] : actionItems;
  const mobileActions = mobileActionItems.length ? `<div class="nt-mobile-nav__section">${mobileActionItems.map((item) => entry(item, 'nt-mobile-nav__item', undefined, newTab)).join('')}</div>` : '';
  const mobileAccount = mobileAccountSection(account, labels);

  const searchConfig = defaults('search') ? config.search : undefined;
  const searchMarkup = searchConfig ? search(searchConfig, id) : '';
  const searchOutlet = outlet('search') ? slot('search') : '';
  const center = searchMarkup || searchOutlet ? `<div class="nt-header__center nt-header__search-region">${searchMarkup}${searchOutlet}</div>` : '';
  const mobileSearch = searchMarkup ? `<div class="nt-mobile-nav__section nt-mobile-nav__search">${search(searchConfig!, `${id}-mobile`)}</div>` : '';

  const drawerContent = `${mobileSearch}${mobile}${mobileActions}${mobileChoices}${mobileSwitcher}${mobileHelp}${mobileNotifications}${mobileAccount}`;
  // The legacy contract always renders the drawer; regions-aware configurations omit an empty one.
  const drawer = drawerContent || !config.regions;
  const direction = config.direction === 'rtl' || config.direction === 'ltr' ? ` dir="${config.direction}"` : '';
  const presentation = config.presentation === 'sticky' ? ' nt-header--sticky' : config.presentation === 'fixed' ? ' nt-header--fixed' : config.presentation === 'embedded' ? ' nt-app-shell__header' : '';
  const variant = config.variant && VARIANTS.has(config.variant) ? ` nt-header--${config.variant}` : '';
  const trigger = drawer ? `<button class="nt-header__mobile-trigger nt-header__action" type="button" id="${id}-mobile-trigger" aria-label="${escapeHtml(labels.openNavigation)}" aria-expanded="false" aria-controls="${id}-mobile">${ntRenderHeaderIcon('menu')}</button>` : '';
  const navRegion = on('navigation') ? `<div class="nt-header__nav">${defaults('navigation') ? `<nav class="nt-navbar" aria-label="${escapeHtml(labels.primaryNavigation)}"><ul class="nt-navbar__list">${nav}</ul></nav>` : ''}${outlet('navigation') ? slot('navigation') : ''}</div>` : '';
  const extras = on('actions') ? `<div class="nt-header__extras">${outlet('actions') ? slot('actions') : ''}${actions}${choiceMarkup}${switcher}${helpMarkup}${settingsMarkup}${notificationMarkup}</div>` : '';
  const right = `<div class="nt-header__right">${extras}${accountMarkup}${outlet('account') ? slot('account') : ''}</div>`;
  const header = `<header class="nt-header${presentation}${variant}" id="${id}"${direction} data-nt-header><div class="nt-header__left">${trigger}${brandMarkup}${outlet('brand') ? slot('brand') : ''}</div>${navRegion}${center}${right}</header>`;
  if (!drawer) return header;
  return `${header}<div class="nt-mobile-nav__overlay" id="${id}-backdrop" hidden></div><aside class="nt-mobile-nav nt-mobile-nav--drawer" id="${id}-mobile" data-nt-header-mobile${direction} aria-labelledby="${id}-mobile-title" hidden><div class="nt-mobile-nav__header"><div class="nt-mobile-nav__brand">${logoMarkup}<span class="nt-mobile-nav__title" id="${id}-mobile-title">${brandName}</span></div><button type="button" class="nt-mobile-nav__close" aria-label="${escapeHtml(labels.closeNavigation)}">${ntRenderHeaderIcon('close')}</button></div><nav class="nt-mobile-nav__body" aria-label="${escapeHtml(labels.mobileNavigation)}">${drawerContent}</nav></aside>`;
}
