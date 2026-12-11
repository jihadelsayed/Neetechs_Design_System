import { ntEscapeHtml } from '../utils/html.js';
import type { NtNavIconRegistry } from './icons.js';
import { ntCreateNavIconRegistry } from './icons.js';
import { ntCheckNavHref } from './url.js';
import type { NtNavBadge, NtNavRegionView, NtNavView } from './types.js';

/**
 * Framework-free renderers. Every presentation reads the same resolved view
 * from the engine; they differ only in markup and CSS. All text is escaped;
 * icons come from the engine's allowlisted registry.
 */

export interface NtNavRenderLabels {
  /** Appended (visually hidden) to links that open a new tab. */
  readonly newTab: string;
  /** Appended (visually hidden) to links to another site. */
  readonly external: string;
}

export const NT_NAV_RENDER_LABELS: NtNavRenderLabels = {
  newTab: '(opens in a new tab)',
  external: '(external site)',
};

/** Parts a custom item template can compose. All are safe HTML strings. */
export interface NtNavItemParts {
  readonly icon: string;
  readonly label: string;
  readonly badge: string;
  readonly suffix: string;
}

export interface NtNavRenderOptions {
  /** Accessible name of the navigation landmark or menu. */
  readonly label: string;
  /** Prefix for generated ids; unique per rendered instance. Default "nt-nav". */
  readonly idPrefix?: string;
  /** Icon registry (normally engine.icons). Default: built-in icons only. */
  readonly icons?: NtNavIconRegistry;
  readonly labels?: Partial<NtNavRenderLabels>;
  /**
   * Custom item content. Receives the view and the default parts and returns
   * HTML. Application code only: escape any data you add with ntEscapeHtml.
   */
  readonly itemContent?: (view: NtNavView, parts: NtNavItemParts) => string;
}

export type NtNavDensity = 'compact' | 'comfortable' | 'spacious';
export type NtNavTreeVariant = 'default' | 'icons' | 'horizontal';

export interface NtNavTreeOptions extends NtNavRenderOptions {
  /** default: vertical expandable tree; icons: icon rail; horizontal: inline list (footers). */
  readonly variant?: NtNavTreeVariant;
  readonly density?: NtNavDensity;
}

const escape = ntEscapeHtml;
const defaultIcons = ntCreateNavIconRegistry();

function prefixOf(options: NtNavRenderOptions): string {
  return /^[A-Za-z][\w-]{0,40}$/.test(options.idPrefix ?? '') ? (options.idPrefix as string) : 'nt-nav';
}

function domId(prefix: string, id: string, suffix: string): string {
  return `${prefix}-${id.replace(/[^\w-]/g, '_')}-${suffix}`;
}

/** Badge text with the overflow rule applied ("99+"). */
export function ntNavBadgeText(badge: NtNavBadge): string {
  if (typeof badge.value === 'number') {
    const max = badge.max ?? 99;
    return badge.value > max ? `${max}+` : String(badge.value);
  }
  return badge.value;
}

export function ntRenderNavBadge(badge: NtNavBadge | null, className = 'nt-nav__badge'): string {
  if (!badge) return '';
  const text = ntNavBadgeText(badge);
  const label = badge.label ?? String(badge.value);
  const visible = `<span aria-hidden="true">${escape(text)}</span>`;
  const spoken = `<span class="nt-sr-only">${escape(label)}</span>`;
  return `<span class="nt-badge nt-badge--sm nt-badge--${badge.tone ?? 'neutral'} ${className}">${visible}${spoken}</span>`;
}

function parts(view: NtNavView, options: NtNavRenderOptions, iconClass: string, labelClass: string): NtNavItemParts {
  const icons = options.icons ?? defaultIcons;
  const labels = { ...NT_NAV_RENDER_LABELS, ...options.labels };
  const badge = view.kind === 'divider' || view.kind === 'section' ? '' : ntRenderNavBadge(view.badge);
  let suffix = '';
  if (view.kind === 'link' && (view.external || view.target === '_blank')) {
    const note = view.target === '_blank' ? labels.newTab : labels.external;
    suffix = `${icons.renderIcon('external', 'nt-nav__external')}<span class="nt-sr-only"> ${escape(note)}</span>`;
  }
  const icon = view.kind === 'divider' || view.kind === 'section' ? '' : icons.renderIcon(view.icon, iconClass);
  return { icon, label: `<span class="${labelClass}">${escape(view.text)}</span>`, badge, suffix };
}

function content(view: NtNavView, options: NtNavRenderOptions, iconClass: string, labelClass: string): string {
  const p = parts(view, options, iconClass, labelClass);
  return options.itemContent ? options.itemContent(view, p) : `${p.icon}${p.label}${p.badge}${p.suffix}`;
}

function extraClasses(view: NtNavView): string {
  return view.classNames.length > 0 ? ` ${view.classNames.map(escape).join(' ')}` : '';
}

function liClass(view: NtNavView): string {
  const extra = extraClasses(view).trim();
  return extra ? ` class="${extra}"` : '';
}

function titleAttribute(view: NtNavView, always: boolean): string {
  if (view.kind === 'divider' || view.kind === 'section') return '';
  const title = view.tooltip ?? (always ? view.text : null);
  return title ? ` title="${escape(title)}"` : '';
}

/** href/target/rel/aria-current attributes for route and link entries. */
function linkAttributes(view: NtNavView): string {
  if (view.kind === 'route') {
    if (view.disabled) return ' aria-disabled="true"';
    return ` href="${escape(view.route)}"${view.active ? ' aria-current="page"' : ''}`;
  }
  if (view.kind === 'link') {
    if (view.disabled) return ' aria-disabled="true"';
    const rel = view.external || view.target === '_blank' ? ' rel="noopener noreferrer"' : '';
    const target = view.target === '_blank' ? ' target="_blank"' : '';
    return ` href="${escape(view.href)}"${target}${rel}`;
  }
  return '';
}

/* ------------------------------------------------------------------------ *
 * Tree: sidebar, mobile drawer, footer columns, icon rail
 * ------------------------------------------------------------------------ */

export function ntRenderNavTree(view: NtNavRegionView, options: NtNavTreeOptions): string {
  const prefix = prefixOf(options);
  const variant = options.variant ?? 'default';
  const icons = options.icons ?? defaultIcons;
  const classes = ['nt-nav'];
  if (variant !== 'default') classes.push(`nt-nav--${variant}`);
  if (options.density && options.density !== 'comfortable') classes.push(`nt-nav--${options.density}`);

  const list = (items: readonly NtNavView[]): string => {
    const body = items.map(entry).join('');
    return body === '' ? '' : `<ul class="nt-nav__list" role="list">${body}</ul>`;
  };

  const entry = (item: NtNavView): string => {
    if (item.kind === 'divider') return '<li class="nt-nav__divider" aria-hidden="true"></li>';
    if (item.kind === 'section') {
      const headingId = domId(prefix, item.id, 'heading');
      return (
        `<li class="nt-nav__section${extraClasses(item)}">` +
        `<span class="nt-nav__heading" id="${headingId}">${escape(item.text)}</span>` +
        `<ul class="nt-nav__list" role="list" aria-labelledby="${headingId}">${item.children.map(entry).join('')}</ul></li>`
      );
    }
    const state = [
      item.active ? ' nt-nav__link--active' : '',
      item.inActiveTrail ? ' nt-nav__link--trail' : '',
      item.kind === 'action' && item.danger ? ' nt-nav__link--danger' : '',
    ].join('');
    const body = content(item, options, 'nt-nav__icon', 'nt-nav__label');
    const title = titleAttribute(item, variant === 'icons');
    const data = ` data-nt-nav-id="${escape(item.id)}"`;
    if (item.kind === 'group') {
      const listId = domId(prefix, item.id, 'list');
      const chevron = icons.renderIcon('chevron', 'nt-nav__chevron');
      return (
        `<li class="nt-nav__item${extraClasses(item)}">` +
        `<button type="button" class="nt-nav__link nt-nav__toggle${state}"${data}${title} aria-expanded="${item.open}" aria-controls="${listId}"${item.disabled ? ' disabled' : ''}>${body}${chevron}</button>` +
        `<ul class="nt-nav__list nt-nav__list--nested" role="list" id="${listId}"${item.open ? '' : ' hidden'}>${item.children.map(entry).join('')}</ul></li>`
      );
    }
    if (item.kind === 'action') {
      return `<li class="nt-nav__item${extraClasses(item)}"><button type="button" class="nt-nav__link${state}"${data}${title}${item.disabled ? ' disabled' : ''}>${body}</button></li>`;
    }
    return `<li class="nt-nav__item${extraClasses(item)}"><a class="nt-nav__link${state}"${data}${title}${linkAttributes(item)}>${body}</a></li>`;
  };

  const inner = list(view.items);
  return `<nav class="${classes.join(' ')}" aria-label="${escape(options.label)}" data-nt-nav-region="${escape(view.region)}">${inner}</nav>`;
}

/* ------------------------------------------------------------------------ *
 * Bar: header-style horizontal navigation with disclosure panels
 * ------------------------------------------------------------------------ */

export function ntRenderNavBar(view: NtNavRegionView, options: NtNavRenderOptions): string {
  const prefix = prefixOf(options);
  const icons = options.icons ?? defaultIcons;

  const panelEntries = (items: readonly NtNavView[]): string =>
    items
      .map((item) => {
        if (item.kind === 'divider') return '<li class="nt-nav__divider" aria-hidden="true"></li>';
        if (item.kind === 'section' || item.kind === 'group') {
          const headingId = domId(prefix, item.id, 'heading');
          return (
            `<li class="nt-nav__section${extraClasses(item)}"><span class="nt-nav__heading" id="${headingId}">${escape(item.text)}</span>` +
            `<ul class="nt-navbar__panel-list" role="list" aria-labelledby="${headingId}">${panelEntries(item.children)}</ul></li>`
          );
        }
        const description = item.description ? `<span class="nt-navbar__panel-description">${escape(item.description)}</span>` : '';
        const body = `${content(item, options, 'nt-navbar__icon', 'nt-navbar__panel-title')}${description}`;
        const data = ` data-nt-nav-id="${escape(item.id)}"`;
        if (item.kind === 'action') {
          return `<li${liClass(item)}><button type="button" class="nt-navbar__panel-link"${data}${item.disabled ? ' aria-disabled="true"' : ''}>${body}</button></li>`;
        }
        return `<li${liClass(item)}><a class="nt-navbar__panel-link"${data}${linkAttributes(item)}>${body}</a></li>`;
      })
      .join('');

  const top = view.items
    .map((item) => {
      if (item.kind === 'divider') return '';
      const active = item.active || item.inActiveTrail;
      const itemClass = `nt-navbar__item${active ? ' nt-navbar__item--active' : ''}${extraClasses(item)}`;
      const data = ` data-nt-nav-id="${escape(item.id)}"`;
      if (item.kind === 'group' || item.kind === 'section') {
        const panelId = domId(prefix, item.id, 'panel');
        const chevron = icons.renderIcon('chevron-down', 'nt-navbar__chevron');
        const label = item.kind === 'group' ? content(item, options, 'nt-navbar__icon', 'nt-navbar__label') : escape(item.text);
        const disabled = item.kind === 'group' && item.disabled ? ' disabled' : '';
        return (
          `<li class="${itemClass}"><button type="button" class="nt-navbar__trigger"${data} aria-expanded="false" aria-controls="${panelId}"${disabled}>${label}${chevron}</button>` +
          `<div class="nt-navbar__panel" id="${panelId}" hidden><ul class="nt-navbar__panel-list" role="list">${panelEntries(item.children)}</ul></div></li>`
        );
      }
      const linkClass = `nt-navbar__link${item.active ? ' nt-navbar__link--active' : ''}${item.disabled ? ' nt-navbar__link--disabled' : ''}`;
      const body = content(item, options, 'nt-navbar__icon', 'nt-navbar__label');
      if (item.kind === 'action') {
        return `<li class="${itemClass}"><button type="button" class="${linkClass}"${data}${item.disabled ? ' disabled' : ''}>${body}</button></li>`;
      }
      return `<li class="${itemClass}"><a class="${linkClass}"${data}${titleAttribute(item, false)}${linkAttributes(item)}>${body}</a></li>`;
    })
    .join('');
  return `<nav class="nt-navbar" aria-label="${escape(options.label)}" data-nt-nav-region="${escape(view.region)}"><ul class="nt-navbar__list" role="list">${top}</ul></nav>`;
}

/* ------------------------------------------------------------------------ *
 * Menu: dropdown and context menus (role="menu")
 * ------------------------------------------------------------------------ */

export function ntRenderNavMenu(items: readonly NtNavView[], options: NtNavRenderOptions): string {
  const prefix = prefixOf(options);
  const entries = (list: readonly NtNavView[]): string =>
    list
      .map((item) => {
        if (item.kind === 'divider') return '<div class="nt-menu__separator" role="separator"></div>';
        if (item.kind === 'section' || item.kind === 'group') {
          const titleId = domId(prefix, item.id, 'title');
          return (
            `<div class="nt-menu__group${extraClasses(item)}" role="group" aria-labelledby="${titleId}">` +
            `<span class="nt-menu__group-title" id="${titleId}">${escape(item.text)}</span>` +
            `<div class="nt-menu__sub">${entries(item.children)}</div></div>`
          );
        }
        const p = parts(item, options, 'nt-nav__icon', 'nt-menu__item-title');
        const icon = p.icon ? `<span class="nt-menu__item-icon">${p.icon}</span>` : '';
        const main = `<span class="nt-menu__item-main">${p.label}</span>`;
        const meta = p.badge ? `<span class="nt-menu__item-meta">${p.badge}</span>` : '';
        const body = options.itemContent ? options.itemContent(item, p) : `${icon}${main}${meta}${p.suffix}`;
        const state = `${item.active ? ' nt-menu__item--active' : ''}${item.kind === 'action' && item.danger ? ' nt-menu__item--danger' : ''}${item.disabled ? ' nt-menu__item--disabled' : ''}`;
        const common = `class="nt-menu__item${state}${extraClasses(item)}" role="menuitem" tabindex="-1" data-nt-nav-id="${escape(item.id)}"${item.disabled ? ' aria-disabled="true"' : ''}`;
        if (item.kind === 'action') return `<button type="button" ${common}>${body}</button>`;
        return `<a ${common}${linkAttributes(item)}>${body}</a>`;
      })
      .join('');
  return `<div class="nt-menu nt-menu--elevated" role="menu" aria-label="${escape(options.label)}">${entries(items)}</div>`;
}

/* ------------------------------------------------------------------------ *
 * Breadcrumb
 * ------------------------------------------------------------------------ */

export interface NtNavBreadcrumbOptions {
  readonly label: string;
  /** Entries before the trail, for example the application home. */
  readonly leading?: readonly { readonly text: string; readonly href: string }[];
}

/** Renders the active trail. Groups and sections appear as plain text (they have no destination). */
export function ntRenderNavBreadcrumb(trail: readonly NtNavView[], options: NtNavBreadcrumbOptions): string {
  const separator = '<span class="nt-breadcrumb__separator" aria-hidden="true">/</span>';
  const crumbs: string[] = [];
  for (const lead of options.leading ?? []) {
    // Leading crumbs come from the caller: only http(s), mailto, tel and relative URLs become links.
    const safe = ntCheckNavHref(lead.href);
    crumbs.push(safe
      ? `<a class="nt-breadcrumb__link" href="${escape(safe.href)}">${escape(lead.text)}</a>`
      : `<span class="nt-breadcrumb__text">${escape(lead.text)}</span>`);
  }
  trail.forEach((item, index) => {
    const last = index === trail.length - 1;
    if (last) crumbs.push(`<span class="nt-breadcrumb__current" aria-current="page">${escape(item.text)}</span>`);
    else if (item.kind === 'route' && !item.disabled) crumbs.push(`<a class="nt-breadcrumb__link" href="${escape(item.route)}" data-nt-nav-id="${escape(item.id)}">${escape(item.text)}</a>`);
    else crumbs.push(`<span class="nt-breadcrumb__text">${escape(item.text)}</span>`);
  });
  if (crumbs.length === 0) return '';
  const items = crumbs.map((crumb, index) => `<li class="nt-breadcrumb__item">${crumb}${index < crumbs.length - 1 ? separator : ''}</li>`);
  return `<nav class="nt-breadcrumb" aria-label="${escape(options.label)}"><ol class="nt-breadcrumb__list">${items.join('')}</ol></nav>`;
}
