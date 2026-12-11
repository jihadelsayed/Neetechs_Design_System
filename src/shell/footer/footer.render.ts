import { ntEscapeHtml, ntSafeUrl } from '../../utils/html.js';
import { ntCreateNavIconRegistry, type NtNavIconRegistry } from '../../navigation/icons.js';
import { ntNavBadgeText } from '../../navigation/render.js';
import { ntCheckNavHref } from '../../navigation/url.js';
import type { NtNavView } from '../../navigation/types.js';
import type { NtFooterConfig, NtFooterSlot } from './footer.types.js';

const escape = ntEscapeHtml;

export interface NtFooterRenderOptions {
  /** The engine's icon registry, so custom (for example brand) icons render. Default: built-in icons. */
  readonly icons?: NtNavIconRegistry;
}

type Area = 'main' | 'legal' | 'social';

interface Context {
  readonly config: NtFooterConfig;
  readonly icons: NtNavIconRegistry;
}

function domId(config: NtFooterConfig, id: string, suffix: string): string {
  return `${config.id}-${id.replace(/[^\w-]/g, '_')}-${suffix}`;
}

function extra(classNames: readonly string[]): string {
  return classNames.length ? ` ${classNames.map(escape).join(' ')}` : '';
}

function title(view: NtNavView): string {
  return view.kind !== 'divider' && view.kind !== 'section' && view.tooltip ? ` title="${escape(view.tooltip)}"` : '';
}

function badge(view: NtNavView): string {
  if (view.kind === 'divider' || view.kind === 'section' || !view.badge) return '';
  const tone = view.badge.tone ?? 'neutral';
  return ` <span class="nt-badge nt-badge--sm nt-badge--${tone}"><span aria-hidden="true">${escape(ntNavBadgeText(view.badge))}</span><span class="nt-sr-only">${escape(view.badge.label ?? String(view.badge.value))}</span></span>`;
}

/** One link, route or action; groups and sections never reach here. */
function entry(context: Context, view: NtNavView, area: Area): string {
  if (view.kind === 'divider' || view.kind === 'section' || view.kind === 'group') return '';
  const data = `data-nt-nav-id="${escape(view.id)}" data-nt-footer-area="${area}"`;
  if (view.kind === 'action') {
    return `<button type="button" class="nt-footer__link nt-footer__link--action${extra(view.classNames)}" ${data}${view.disabled ? ' disabled' : ''}${title(view)}>${escape(view.text)}${badge(view)}</button>`;
  }
  const href = view.kind === 'route' ? view.route : ntCheckNavHref(view.href)?.href ?? null;
  const newTab = view.kind === 'link' && view.target === '_blank';
  const attrs = view.disabled || !href
    ? ' aria-disabled="true"'
    : ` href="${escape(href)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : view.kind === 'link' && view.external ? ' rel="noopener noreferrer"' : ''}`;
  return `<a class="nt-footer__link${view.disabled ? ' nt-footer__link--disabled' : ''}${extra(view.classNames)}" ${data}${attrs}${view.active ? ' aria-current="page"' : ''}${title(view)}>${escape(view.text)}${badge(view)}${newTab ? `<span class="nt-sr-only"> (${escape(context.config.labels.newTab)})</span>` : ''}</a>`;
}

/** Column items; nested groups and sections become labelled sub-lists, dividers are dropped. */
function items(context: Context, views: readonly NtNavView[], area: Area): string {
  return views.map((view) => {
    if (view.kind === 'divider') return '';
    if (view.kind === 'group' || view.kind === 'section') {
      const heading = domId(context.config, view.id, 'heading');
      return `<li><span class="nt-footer__subheading" id="${heading}">${escape(view.text)}</span><ul class="nt-footer__list nt-footer__list--nested" aria-labelledby="${heading}">${items(context, view.children, area)}</ul></li>`;
    }
    return `<li>${entry(context, view, area)}</li>`;
  }).join('');
}

function columns(context: Context): string {
  const out: string[] = [];
  let loose: NtNavView[] = [];
  const flush = (): void => {
    if (!loose.length) return;
    out.push(`<div class="nt-footer__column"><ul class="nt-footer__list">${items(context, loose, 'main')}</ul></div>`);
    loose = [];
  };
  for (const view of context.config.columns) {
    if (view.kind === 'divider') continue;
    if (view.kind === 'group' || view.kind === 'section') {
      flush();
      const heading = domId(context.config, view.id, 'heading');
      out.push(`<div class="nt-footer__column${extra(view.classNames)}"><h2 class="nt-footer__heading" id="${heading}">${escape(view.text)}</h2><ul class="nt-footer__list" aria-labelledby="${heading}">${items(context, view.children, 'main')}</ul></div>`);
    } else {
      loose.push(view);
    }
  }
  flush();
  return out.join('');
}

function social(context: Context): string {
  const links = context.config.social.filter((view) => view.kind === 'link' || view.kind === 'route');
  if (!links.length) return '';
  return `<ul class="nt-footer__social" aria-label="${escape(context.config.labels.social)}">${links.map((view) => {
    if (view.kind !== 'link' && view.kind !== 'route') return '';
    const href = view.kind === 'route' ? view.route : ntCheckNavHref(view.href)?.href ?? null;
    if (!href || view.disabled) return '';
    const newTab = view.kind === 'link' && view.target === '_blank';
    const name = newTab ? `${view.text} (${context.config.labels.newTab})` : view.text;
    const icon = context.icons.renderIcon(view.icon, 'nt-footer__social-icon')
      || `<span class="nt-footer__social-initial" aria-hidden="true">${escape(Array.from(view.text.trim())[0]?.toUpperCase() ?? '')}</span>`;
    return `<li><a class="nt-footer__social-link" data-nt-nav-id="${escape(view.id)}" data-nt-footer-area="social" href="${escape(href)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : view.kind === 'link' && view.external ? ' rel="noopener noreferrer"' : ''} aria-label="${escape(name)}" title="${escape(view.tooltip ?? view.text)}">${icon}</a></li>`;
  }).join('')}</ul>`;
}

function slot(name: NtFooterSlot): string {
  return `<div class="nt-footer__slot" data-nt-footer-slot="${name}"></div>`;
}

/**
 * Pure, deterministic footer markup on the existing nt-footer classes. Links
 * are escaped and URL-validated; the copyright year is never computed, so
 * server and browser output match. ntMountFooter adds routing and actions.
 */
export function ntRenderFooter(config: NtFooterConfig, options: NtFooterRenderOptions = {}): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(config.id)) throw new Error('ntRenderFooter: id must start with a letter and contain only letters, digits, underscores or hyphens.');
  const context: Context = { config, icons: options.icons ?? ntCreateNavIconRegistry() };
  const { regions, labels } = config;
  const outlet = (name: NtFooterSlot): 'append' | 'replace' | undefined => config.outlets?.[name];

  // Start: brand, tagline and social links.
  const brand = config.brand;
  const brandUrl = brand?.href ? ntSafeUrl(brand.href) : null;
  const logoUrl = brand?.logoUrl ? ntSafeUrl(brand.logoUrl) : null;
  const brandInner = brand ? `${logoUrl ? `<img class="nt-footer__logo" src="${escape(logoUrl)}" alt="">` : ''}<span class="nt-footer__brand-name">${escape(brand.label)}</span>` : '';
  const brandMarkup = brand && regions.brand
    ? `${brandUrl ? `<a class="nt-footer__brand-link" href="${escape(brandUrl)}" data-nt-footer-brand${brand.internal ? ' data-nt-footer-internal' : ''}>${brandInner}</a>` : `<span class="nt-footer__brand-link">${brandInner}</span>`}${brand.tagline ? `<p class="nt-footer__tagline">${escape(brand.tagline)}</p>` : ''}`
    : '';
  const startDefaults = outlet('start') === 'replace' ? '' : brandMarkup + (regions.social ? social(context) : '');
  const start = startDefaults || outlet('start') ? `<div class="nt-footer__brand">${startDefaults}${outlet('start') ? slot('start') : ''}</div>` : '';

  // End: navigation columns, then the end slot.
  const cols = outlet('end') === 'replace' || !regions.navigation ? '' : columns(context);
  const endSlot = outlet('end') ? `<div class="nt-footer__column nt-footer__column--slot">${slot('end')}</div>` : '';
  const nav = cols ? `<nav class="nt-footer__nav" aria-label="${escape(labels.navigation)}">${cols}${endSlot}</nav>` : endSlot ? `<div class="nt-footer__nav">${endSlot}</div>` : '';
  const inner = start || nav ? `<div class="nt-footer__inner">${start}${nav}</div>` : '';

  // Bottom bar: copyright, legal links, bottom slot.
  const copyright = config.copyright && regions.copyright
    ? `<p class="nt-footer__copyright">© ${config.copyright.year !== undefined ? `${escape(String(config.copyright.year))} ` : ''}${escape(config.copyright.holder)}${config.copyright.notice ? ` ${escape(config.copyright.notice)}` : ''}</p>`
    : '';
  const legalItems = regions.legal ? config.legal.filter((view) => view.kind !== 'divider' && view.kind !== 'section' && view.kind !== 'group') : [];
  const legal = legalItems.length ? `<ul class="nt-footer__legal" aria-label="${escape(labels.legal)}">${legalItems.map((view) => `<li>${entry(context, view, 'legal')}</li>`).join('')}</ul>` : '';
  const bottomDefaults = outlet('bottom') === 'replace' ? '' : copyright + legal;
  const bottom = bottomDefaults || outlet('bottom') ? `<div class="nt-footer__bottom">${bottomDefaults}${outlet('bottom') ? slot('bottom') : ''}</div>` : '';

  const classes = ['nt-footer', `nt-footer--${config.variant}`].join(' ');
  const direction = config.direction === 'rtl' || config.direction === 'ltr' ? ` dir="${config.direction}"` : '';
  return `<footer class="${classes}" id="${config.id}" data-nt-footer${direction}>${inner}${bottom}</footer>`;
}
