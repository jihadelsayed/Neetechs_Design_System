import { ntEscapeHtml } from '../../utils/html.js';
import type { NtNavigationEngine } from '../../navigation/engine.js';
import type { NtNavIconRegistry } from '../../navigation/icons.js';
import { ntRenderHeader } from '../header/unified-header.js';
import { ntRenderHeaderIcon } from '../header/unified-header.icons.js';
import { NT_SIDEBAR_REGIONS, ntCreateSidebarConfig } from '../sidebar/sidebar.configure.js';
import { ntRenderSidebar } from '../sidebar/sidebar.render.js';
import { NT_FOOTER_REGIONS, ntCreateFooterConfig } from '../footer/footer.configure.js';
import { ntRenderFooter } from '../footer/footer.render.js';
import type { NtShellConfig, NtShellContentOptions, NtShellContentWidth, NtShellLabels, NtShellLayout, NtShellOptions, NtShellScroll, NtShellSlot } from './app-shell.types.js';

/** English defaults; localized applications pass their own labels. */
export const NT_SHELL_DEFAULT_LABELS: NtShellLabels = Object.freeze({
  skipLink: 'Skip to main content',
  aside: 'Related',
  openNavigation: 'Open navigation',
  secondary: 'Section',
});

export interface NtShellLayoutPreset {
  readonly contentWidth: NtShellContentWidth;
  readonly scroll: NtShellScroll;
}

/** Layout presets. A layout never adds a region: the application still decides whether a sidebar or footer exists. */
export const NT_SHELL_LAYOUTS: Readonly<Record<NtShellLayout, NtShellLayoutPreset>> = Object.freeze({
  workspace: { contentWidth: 'full', scroll: 'page' },
  dashboard: { contentWidth: 'wide', scroll: 'page' },
  public: { contentWidth: 'full', scroll: 'page' },
  documentation: { contentWidth: 'readable', scroll: 'page' },
  settings: { contentWidth: 'readable', scroll: 'page' },
  split: { contentWidth: 'full', scroll: 'regions' },
  centered: { contentWidth: 'centered', scroll: 'page' },
  fullscreen: { contentWidth: 'full', scroll: 'regions' },
  embedded: { contentWidth: 'full', scroll: 'page' },
  auth: { contentWidth: 'centered', scroll: 'page' },
});

const WIDTHS = new Set<string>(['full', 'wide', 'readable', 'centered']);

const escape = ntEscapeHtml;

/**
 * Resolves shell options into renderer input. Sidebar and footer read their
 * menus from the navigation engine; without an engine they render with no
 * menu entries. The header is passed already resolved (ntCreateHeaderConfig).
 */
export function ntCreateShellConfig(options: NtShellOptions = {}, engine: NtNavigationEngine | null = null, content: NtShellContentOptions = {}): NtShellConfig {
  const sidebarNames = content.sidebarRegions ?? NT_SIDEBAR_REGIONS;
  const footerNames = content.footerRegions ?? NT_FOOTER_REGIONS;
  const items = (name: string) => engine?.region(name).items ?? [];
  const sidebar = options.sidebar
    ? ntCreateSidebarConfig(options.sidebar, {
        items: items(sidebarNames.main),
        topItems: items(sidebarNames.top),
        bottomItems: items(sidebarNames.bottom),
        ...(content.sidebarCollapsed === undefined ? {} : { collapsed: content.sidebarCollapsed }),
        ...(content.sidebarOutlets ? { outlets: content.sidebarOutlets } : {}),
      })
    : null;
  const footer = options.footer
    ? ntCreateFooterConfig(options.footer, {
        columns: items(footerNames.main),
        legal: items(footerNames.legal),
        social: items(footerNames.social),
        ...(content.footerOutlets ? { outlets: content.footerOutlets } : {}),
      })
    : null;
  const layout = options.layout && Object.prototype.hasOwnProperty.call(NT_SHELL_LAYOUTS, options.layout) ? options.layout : 'workspace';
  const preset = NT_SHELL_LAYOUTS[layout];
  return {
    id: options.id ?? 'nt-app-shell',
    layout,
    contentWidth: options.contentWidth && WIDTHS.has(options.contentWidth) ? options.contentWidth : preset.contentWidth,
    scroll: options.scroll === 'page' || options.scroll === 'regions' ? options.scroll : preset.scroll,
    labels: { ...NT_SHELL_DEFAULT_LABELS, ...options.labels },
    header: options.header ?? null,
    sidebar,
    footer,
    slots: { banner: false, content: true, aside: false, ...options.slots },
    ...(options.direction ? { direction: options.direction } : {}),
  };
}

export interface NtShellRenderOptions {
  /** The engine's icon registry, so custom menu icons render. */
  readonly icons?: NtNavIconRegistry;
}

function slot(name: NtShellSlot): string {
  return `<div class="nt-app-shell__slot" data-nt-shell-slot="${name}"></div>`;
}

/**
 * Pure, deterministic application shell. It composes the header, sidebar
 * and footer renderers without changing their markup: each region's output
 * sits inside a region host (data-nt-shell-region) exactly as it renders
 * standalone. Landmarks: banner (header), navigation (sidebar), main,
 * complementary (aside slot) and contentinfo (footer), plus a skip link.
 * A missing region removes its grid track.
 */
export function ntRenderAppShell(config: NtShellConfig, options: NtShellRenderOptions = {}): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(config.id)) throw new Error('ntRenderAppShell: id must start with a letter and contain only letters, digits, underscores or hyphens.');
  const { id, labels, header, sidebar, footer, slots } = config;
  const icons = options.icons ? { icons: options.icons } : {};
  const sidebarEnd = sidebar?.position === 'end';
  const drawerBound = sidebar?.offcanvasBelow ?? null;
  const classes = [
    'nt-app-shell',
    'nt-app-shell--composed',
    sidebar ? '' : 'nt-app-shell--no-sidebar',
    sidebarEnd ? 'nt-app-shell--sidebar-end' : '',
    config.layout && config.layout !== 'workspace' ? `nt-app-shell--layout-${config.layout}` : '',
    config.contentWidth && config.contentWidth !== 'full' ? `nt-app-shell--content-${config.contentWidth}` : '',
    config.scroll === 'regions' ? 'nt-app-shell--scroll-regions' : '',
  ].filter(Boolean).join(' ');

  const toggle = sidebar && drawerBound
    ? `<button type="button" class="nt-icon-button nt-icon-button--ghost nt-app-shell__menu-toggle" data-nt-shell-menu="${drawerBound}" aria-label="${escape(labels.openNavigation)}" aria-expanded="false" aria-controls="${sidebar.id}-panel">${ntRenderHeaderIcon('menu')}</button>`
    : '';
  const headerRegion = header ? `<div class="nt-app-shell__region nt-app-shell__region--header" data-nt-shell-region="header">${ntRenderHeader(header)}</div>` : '';
  const top = toggle || headerRegion ? `<div class="nt-app-shell__header">${toggle}${headerRegion}</div>` : '';
  const sidebarRegion = sidebar ? `<div class="nt-app-shell__region nt-app-shell__region--sidebar" data-nt-shell-region="sidebar">${ntRenderSidebar(sidebar, icons)}</div>` : '';
  const aside = slots.aside ? `<aside class="nt-app-shell__aside" aria-label="${escape(labels.aside)}">${slot('aside')}</aside>` : '';
  const secondary = slots.secondary ? `<div class="nt-app-shell__secondary" role="region" aria-label="${escape(labels.secondary ?? 'Section')}">${slot('secondary')}</div>` : '';
  const toolbar = slots.toolbar ? `<div class="nt-app-shell__toolbar">${slot('toolbar')}</div>` : '';
  const status = slots.status ? `<div class="nt-app-shell__status">${slot('status')}</div>` : '';
  const body = `<div class="nt-app-shell__body${aside ? ' nt-app-shell__body--aside' : ''}${secondary ? ' nt-app-shell__body--secondary' : ''}">${secondary}<main class="nt-app-shell__content" id="${id}-main" tabindex="-1">${slots.content ? slot('content') : ''}</main>${aside}</div>`;
  const footerRegion = footer ? `<div class="nt-app-shell__region nt-app-shell__region--footer" data-nt-shell-region="footer">${ntRenderFooter(footer, icons)}</div>` : '';
  const direction = config.direction === 'rtl' || config.direction === 'ltr' ? ` dir="${config.direction}"` : '';

  return `<div class="${classes}" id="${id}" data-nt-app-shell${direction}>`
    + `<a class="nt-skip-link" href="#${id}-main" data-nt-shell-skip>${escape(labels.skipLink)}</a>`
    + sidebarRegion
    + `<div class="nt-app-shell__main">${slots.banner ? slot('banner') : ''}${top}${toolbar}${body}${footerRegion}${status}</div>`
    + `</div>`;
}
