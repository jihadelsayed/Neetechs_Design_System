import { ntEscapeHtml, ntSafeUrl } from '../../utils/html.js';
import { ntCreateNavIconRegistry, type NtNavIconRegistry } from '../../navigation/icons.js';
import { ntNavBadgeText } from '../../navigation/render.js';
import type { NtNavBadge, NtNavView } from '../../navigation/types.js';
import type { NtSidebarConfig, NtSidebarRegion } from './sidebar.types.js';

const escape = ntEscapeHtml;
const OFFCANVAS = new Set(['sm', 'md', 'lg', 'xl', 'always']);

export interface NtSidebarRenderOptions {
  /** The engine's icon registry, so custom icons render. Default: built-in icons. */
  readonly icons?: NtNavIconRegistry;
}

/** Which engine region an entry belongs to, so clicks reach the right region. */
type Area = 'main' | 'top' | 'bottom';

/** Where an entry is rendered: in the icon rail, and beside siblings with icons. */
interface Place {
  readonly rail: boolean;
  readonly align: boolean;
}

interface Context {
  readonly config: NtSidebarConfig;
  readonly icons: NtNavIconRegistry;
}

function domId(config: NtSidebarConfig, area: Area, id: string, suffix: string): string {
  return `${config.id}-${area}-${id.replace(/[^\w-]/g, '_')}-${suffix}`;
}

function badge(value: NtNavBadge | null): string {
  if (!value) return '';
  const tone = value.tone ?? 'neutral';
  if (value.dot) return `<span class="nt-sidebar__status nt-sidebar__status--${tone}"><span class="nt-sr-only">${escape(value.label ?? String(value.value))}</span></span>`;
  return `<span class="nt-badge nt-badge--sm nt-badge--${tone} nt-sidebar__item-badge"><span aria-hidden="true">${escape(ntNavBadgeText(value))}</span><span class="nt-sr-only">${escape(value.label ?? String(value.value))}</span></span>`;
}

function hasIcon(context: Context, view: NtNavView): boolean {
  return view.kind !== 'divider' && view.kind !== 'section' && view.icon !== null && context.icons.hasIcon(view.icon);
}

function icon(context: Context, view: NtNavView & { readonly icon: string | null }, className: string, place: Place): string {
  const { iconMode = 'auto' } = context.config;
  if (!place.rail && iconMode === 'none') return '';
  const markup = context.icons.renderIcon(view.icon, className);
  if (markup) return markup;
  // Expanded lists show text only, or keep labels aligned beside siblings with icons.
  if (!place.rail && iconMode === 'auto') return place.align ? `<span class="${className}" aria-hidden="true"></span>` : '';
  // The rail needs something visible for entries without an icon.
  const initial = Array.from(view.text.trim())[0]?.toUpperCase() ?? '';
  return `<span class="${className} nt-sidebar__item-initial" aria-hidden="true">${escape(initial)}</span>`;
}

function title(context: Context, view: NtNavView): string {
  if (!context.config.tooltips || view.kind === 'divider' || view.kind === 'section') return '';
  return view.tooltip ? ` title="${escape(view.tooltip)}"` : '';
}

function entry(context: Context, view: NtNavView, area: Area, depth: number, place: Place): string {
  const { config } = context;
  switch (view.kind) {
    case 'divider':
      return '<hr class="nt-sidebar__divider">';
    case 'section': {
      const heading = domId(config, area, view.id, 'heading');
      return `<div class="nt-sidebar__section${extra(view.classNames)}" role="group" aria-labelledby="${heading}"><span class="nt-sidebar__section-label" id="${heading}">${escape(view.text)}</span>${list(context, view.children, area, depth, place.rail)}</div>`;
    }
    case 'group': {
      const panel = domId(config, area, view.id, 'items');
      if (place.rail && config.railGroups !== 'inline') {
        const heading = domId(config, area, view.id, 'title');
        return `<div class="nt-sidebar__group nt-sidebar__group--flyout${extra(view.classNames)}" data-state="closed">`
          + `<button type="button" class="nt-sidebar__item nt-sidebar__flyout-trigger${view.inActiveTrail ? ' nt-sidebar__item--trail' : ''}" data-nt-nav-id="${escape(view.id)}" data-nt-sidebar-area="${area}" data-nt-sidebar-flyout aria-expanded="false" aria-controls="${panel}"${view.disabled ? ' disabled' : ''}${title(context, view)}>`
          + `${icon(context, view, 'nt-sidebar__item-icon', place)}<span class="nt-sidebar__item-label">${escape(view.text)}</span>${badge(view.badge)}</button>`
          + `<div class="nt-sidebar__flyout" id="${panel}" role="group" aria-labelledby="${heading}" hidden><span class="nt-sidebar__flyout-title" id="${heading}">${escape(view.text)}</span>${list(context, view.children, area, 0, false)}</div></div>`;
      }
      const state = view.open ? 'open' : 'closed';
      return `<div class="nt-sidebar__group${depth > 0 ? ' nt-sidebar__group--nested' : ''}${extra(view.classNames)}" data-state="${state}">`
        + `<button type="button" class="nt-sidebar__group-trigger nt-sidebar__group-trigger--item${view.inActiveTrail ? ' nt-sidebar__group-trigger--trail' : ''}" data-nt-nav-id="${escape(view.id)}" data-nt-sidebar-area="${area}" aria-expanded="${view.open}" aria-controls="${panel}"${view.disabled ? ' disabled' : ''}${title(context, view)}>`
        + `${icon(context, view, 'nt-sidebar__item-icon', place)}<span class="nt-sidebar__group-label">${escape(view.text)}</span>${badge(view.badge)}${context.icons.renderIcon('chevron-down', 'nt-sidebar__group-chevron')}</button>`
        + `<div class="nt-sidebar__group-items" id="${panel}"${view.open || place.rail ? '' : ' inert'}><div class="nt-sidebar__group-inner">${list(context, view.children, area, depth + 1, place.rail)}</div></div></div>`;
    }
    case 'action':
      return `<button type="button" class="nt-sidebar__item${view.danger ? ' nt-sidebar__item--danger' : ''}${view.disabled ? ' nt-sidebar__item--disabled' : ''}${extra(view.classNames)}" data-nt-nav-id="${escape(view.id)}" data-nt-sidebar-area="${area}"${view.disabled ? ' disabled' : ''}${title(context, view)}>`
        + `${icon(context, view, 'nt-sidebar__item-icon', place)}<span class="nt-sidebar__item-label">${escape(view.text)}</span>${badge(view.badge)}</button>`;
    default: {
      const href = view.kind === 'route' ? view.route : ntSafeUrl(view.href);
      const newTab = view.kind === 'link' && view.target === '_blank';
      const classes = `nt-sidebar__item${view.active ? ' nt-sidebar__item--active' : ''}${view.inActiveTrail ? ' nt-sidebar__item--trail' : ''}${view.disabled ? ' nt-sidebar__item--disabled' : ''}${extra(view.classNames)}`;
      const attrs = view.disabled || !href
        ? ' aria-disabled="true"'
        : ` href="${escape(href)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : view.kind === 'link' && view.external ? ' rel="noopener noreferrer"' : ''}`;
      return `<a class="${classes}" data-nt-nav-id="${escape(view.id)}" data-nt-sidebar-area="${area}"${attrs}${view.active ? ' aria-current="page"' : ''}${title(context, view)}>`
        + `${icon(context, view, 'nt-sidebar__item-icon', place)}<span class="nt-sidebar__item-label">${escape(view.text)}</span>${badge(view.badge)}${newTab ? context.icons.renderIcon('external', 'nt-sidebar__external') : ''}${newTab ? `<span class="nt-sr-only"> (${escape(config.labels.newTab)})</span>` : ''}</a>`;
    }
  }
}

function extra(classNames: readonly string[]): string {
  return classNames.length ? ` ${classNames.map(escape).join(' ')}` : '';
}

function list(context: Context, views: readonly NtNavView[], area: Area, depth: number, rail = context.config.collapsed): string {
  const place: Place = { rail, align: views.some((view) => hasIcon(context, view)) };
  return views.map((view) => entry(context, view, area, depth, place)).join('');
}

function slot(region: NtSidebarRegion): string {
  return `<div class="nt-sidebar__slot" data-nt-sidebar-slot="${region}"></div>`;
}

/**
 * Pure, deterministic sidebar markup on the existing nt-sidebar classes.
 * The frame wraps the panel and its drawer backdrop; ntMountSidebar adds
 * behavior. Server and browser render the same markup for the same state.
 */
export function ntRenderSidebar(config: NtSidebarConfig, options: NtSidebarRenderOptions = {}): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(config.id)) throw new Error('ntRenderSidebar: id must start with a letter and contain only letters, digits, underscores or hyphens.');
  const context: Context = { config, icons: options.icons ?? ntCreateNavIconRegistry() };
  const { id, labels, regions } = config;
  const outlet = (region: NtSidebarRegion): 'append' | 'replace' | undefined => (regions[region] ? config.outlets?.[region] : undefined);
  const defaults = (region: NtSidebarRegion): boolean => regions[region] && outlet(region) !== 'replace';
  const withSlot = (region: NtSidebarRegion, content: string): string => (outlet(region) ? content + slot(region) : content);

  const brand = config.brand;
  const brandUrl = brand?.href ? ntSafeUrl(brand.href) : null;
  const logoUrl = brand?.logoUrl ? ntSafeUrl(brand.logoUrl) : null;
  const logo = logoUrl
    ? `<img class="nt-sidebar__logo-image" src="${escape(logoUrl)}" alt="">`
    : brand ? `<span class="nt-sidebar__logo" aria-hidden="true">${escape(Array.from(brand.label.trim())[0]?.toUpperCase() ?? '')}</span>` : '';
  const brandInner = brand ? `${logo}<span class="nt-sidebar__brand-text"><span class="nt-sidebar__brand-name">${escape(brand.label)}</span>${brand.subtitle ? `<span class="nt-sidebar__brand-subtitle">${escape(brand.subtitle)}</span>` : ''}</span>` : '';
  const brandBody = !brand || !defaults('brand') ? '' : brandUrl
    ? `<a class="nt-sidebar__brand-link" href="${escape(brandUrl)}" data-nt-sidebar-brand${brand.internal ? ' data-nt-sidebar-internal' : ''}>${brandInner}</a>`
    : `<span class="nt-sidebar__brand-link">${brandInner}</span>`;
  const close = `<button type="button" class="nt-icon-button nt-icon-button--ghost nt-icon-button--sm nt-sidebar__close" data-nt-sidebar-close aria-label="${escape(labels.close)}">${context.icons.renderIcon('close', 'nt-sidebar__close-icon')}</button>`;
  const brandRegion = regions.brand && (brandBody || outlet('brand')) ? `<div class="nt-sidebar__brand">${withSlot('brand', brandBody)}${close}</div>` : '';

  const top = regions.top && (config.topItems.length || outlet('top'))
    ? `<div class="nt-sidebar__top">${withSlot('top', defaults('top') ? list(context, config.topItems, 'top', 0) : '')}</div>` : '';
  const search = config.search && defaults('search')
    ? `<div class="nt-sidebar__search"><button type="button" class="nt-search-bar__control nt-sidebar__search-trigger" data-nt-sidebar-action="${escape(config.search.action)}"${config.tooltips ? ` title="${escape(config.search.label)}"` : ''}>${context.icons.renderIcon('search', 'nt-sidebar__item-icon')}<span class="nt-sidebar__item-label">${escape(config.search.label)}</span>${config.search.shortcut ? `<kbd class="nt-sidebar__search-kbd" aria-hidden="true">${escape(config.search.shortcut)}</kbd>` : ''}</button>${outlet('search') ? slot('search') : ''}</div>`
    : outlet('search') ? `<div class="nt-sidebar__search">${slot('search')}</div>` : '';
  const filter = config.filter && !config.collapsed
    ? `<div class="nt-sidebar__filter"><label class="nt-sr-only" for="${id}-filter">${escape(config.filter.label)}</label><input class="nt-input nt-input--sm" id="${id}-filter" type="search" autocomplete="off" placeholder="${escape(config.filter.label)}" data-nt-sidebar-filter><p class="nt-sidebar__filter-empty" role="status" data-nt-sidebar-filter-empty hidden>${escape(config.filter.emptyLabel)}</p></div>` : '';
  const nav = regions.navigation ? `${filter}<div class="nt-sidebar__nav">${withSlot('navigation', defaults('navigation') ? list(context, config.items, 'main', 0) : '')}</div>` : '';
  const bottom = regions.bottom && (config.bottomItems.length || outlet('bottom'))
    ? `<div class="nt-sidebar__bottom">${withSlot('bottom', defaults('bottom') ? list(context, config.bottomItems, 'bottom', 0) : '')}</div>` : '';
  const collapse = config.collapsible
    ? `<button type="button" class="nt-sidebar__item nt-sidebar__collapse" data-nt-sidebar-collapse aria-expanded="${!config.collapsed}" aria-controls="${id}-panel"${config.tooltips && config.collapsed ? ` title="${escape(labels.expand)}"` : ''}>${context.icons.renderIcon('chevron', 'nt-sidebar__item-icon nt-sidebar__collapse-icon')}<span class="nt-sidebar__item-label">${escape(config.collapsed ? labels.expand : labels.collapse)}</span></button>` : '';
  const footerSlot = outlet('footer') ? slot('footer') : '';
  const footnote = config.footnote && regions.footer && !config.collapsed ? `<p class="nt-sidebar__footnote">${escape(config.footnote)}</p>` : '';
  const footer = (regions.footer && footerSlot) || collapse || footnote ? `<div class="nt-sidebar__footer">${regions.footer ? footerSlot : ''}${collapse}${footnote}</div>` : '';
  const resize = config.resizable && !config.collapsed && config.offcanvasBelow !== 'always'
    ? `<div class="nt-sidebar-frame__resize" role="separator" tabindex="0" aria-orientation="vertical" aria-label="${escape(labels.resize ?? 'Resize sidebar')}" aria-controls="${id}-panel" data-nt-sidebar-resize></div>` : '';

  const frameClasses = [
    'nt-sidebar-frame',
    `nt-sidebar-frame--${config.variant}`,
    config.position === 'end' ? 'nt-sidebar-frame--end' : '',
    config.offcanvasBelow && OFFCANVAS.has(config.offcanvasBelow) ? `nt-sidebar-frame--offcanvas-${config.offcanvasBelow}` : '',
  ].filter(Boolean).join(' ');
  const panelClasses = [
    'nt-sidebar',
    config.variant === 'floating' ? 'nt-sidebar--floating' : '',
    config.variant === 'compact' || config.density === 'compact' ? 'nt-sidebar--compact' : '',
    config.density === 'spacious' ? 'nt-sidebar--spacious' : '',
    config.collapsed ? 'nt-sidebar--collapsed' : '',
  ].filter(Boolean).join(' ');
  const style = [config.width ? `--nt-sidebar-width: ${config.width}` : '', config.collapsedWidth ? `--nt-sidebar-width-collapsed: ${config.collapsedWidth}` : ''].filter(Boolean).join('; ');
  const direction = config.direction === 'rtl' || config.direction === 'ltr' ? ` dir="${config.direction}"` : '';
  return `<div class="${frameClasses}" id="${id}" data-nt-sidebar-frame${direction}${style ? ` style="${escape(style)}"` : ''}>`
    + `<div class="nt-sidebar-frame__backdrop" id="${id}-backdrop" hidden></div>`
    + `<div class="nt-sidebar-frame__panel" id="${id}-panel" data-state="closed">`
    + `<nav class="${panelClasses}" aria-label="${escape(labels.navigation)}">${brandRegion}${top}${search}${nav}${bottom}${footer}</nav>`
    + `</div>${resize}</div>`;
}
