import type { NtNavItemInput, NtNavRegionConfig, NtNavView } from '../../navigation/types.js';
import type {
  NtSidebarBrand,
  NtSidebarConfig,
  NtSidebarLabels,
  NtConfigurableSidebarOptions,
  NtSidebarRegion,
  NtSidebarRegionNames,
} from './sidebar.types.js';
import { NT_SIDEBAR_VARIANTS, ntIsSidebarVariant } from './sidebar.variants.js';

/** English defaults; localized applications pass their own labels. */
export const NT_SIDEBAR_DEFAULT_LABELS: NtSidebarLabels = Object.freeze({
  navigation: 'Sidebar',
  collapse: 'Collapse sidebar',
  expand: 'Expand sidebar',
  close: 'Close navigation',
  newTab: 'opens in a new tab',
});

/** Default engine region names. Give each sidebar instance its own names to keep menus independent. */
export const NT_SIDEBAR_REGIONS: NtSidebarRegionNames = Object.freeze({ main: 'sidebar', top: 'sidebar-top', bottom: 'sidebar-bottom' });

// Plain lengths and design tokens only: nothing that can break out of a style declaration.
const LENGTH = /^(?:\d{1,4}(?:\.\d{1,3})?(?:px|rem|em|ch|vw|%)|var\(--nt-[a-z0-9-]+\))$/;

/** A CSS length safe to place in a custom property, or undefined. */
export function ntSidebarLength(value: string | undefined): string | undefined {
  return typeof value === 'string' && LENGTH.test(value.trim()) ? value.trim() : undefined;
}

export interface NtSidebarMenuDefaults {
  readonly main?: readonly NtNavItemInput[];
  readonly top?: readonly NtNavItemInput[];
  readonly bottom?: readonly NtNavItemInput[];
}

/**
 * Navigation engine regions for a sidebar: the main region composes menus
 * with menuMode (append when menus are given without one); top and bottom
 * menus append to their defaults.
 */
export function ntSidebarNavigationRegions(
  options: NtConfigurableSidebarOptions,
  defaults: NtSidebarMenuDefaults = {},
  names: NtSidebarRegionNames = NT_SIDEBAR_REGIONS,
): Record<string, NtNavRegionConfig> {
  return {
    // Menus without a mode append to the defaults (the engine's 'default' mode would ignore them).
    [names.main]: { defaults: defaults.main ?? [], menuMode: options.menuMode ?? (options.menus ? 'append' : 'default'), ...(options.menus ? { menus: options.menus } : {}) },
    [names.top]: { defaults: defaults.top ?? [], menuMode: 'append', ...(options.topMenus ? { menus: options.topMenus } : {}) },
    [names.bottom]: { defaults: defaults.bottom ?? [], menuMode: 'append', ...(options.bottomMenus ? { menus: options.bottomMenus } : {}) },
  };
}

export interface NtSidebarContent {
  readonly items?: readonly NtNavView[];
  readonly topItems?: readonly NtNavView[];
  readonly bottomItems?: readonly NtNavView[];
  /** Rail state from the sidebar state; defaults to the variant or defaultCollapsed. */
  readonly collapsed?: boolean;
  readonly outlets?: Partial<Record<NtSidebarRegion, 'append' | 'replace'>>;
}

function brandFrom(options: NtConfigurableSidebarOptions): NtSidebarBrand | undefined {
  const branding = options.branding;
  const name = branding?.name?.trim();
  if (!name) return undefined;
  const home = branding?.homeRoute ?? '/';
  return {
    label: name,
    href: home,
    internal: home.startsWith('/') && !home.startsWith('//'),
    ...(branding?.subtitle ? { subtitle: branding.subtitle } : {}),
    ...(branding?.logo ? { logoUrl: branding.logo } : {}),
  };
}

/** Resolves options and runtime content into renderer input; null when disabled. */
export function ntCreateSidebarConfig(options: NtConfigurableSidebarOptions = {}, content: NtSidebarContent = {}): NtSidebarConfig | null {
  if (options.enabled === false) return null;
  const variant = ntIsSidebarVariant(options.variant) ? options.variant : 'standard';
  const preset = NT_SIDEBAR_VARIANTS[variant];
  const features = options.features ?? {};
  const regions: Record<NtSidebarRegion, boolean> = { ...preset.regions, ...options.regions };
  if (features.branding === false) regions.brand = false;
  if (features.workspaceSwitcher === false) regions.top = false;
  if (features.search === false) regions.search = false;
  const brand = brandFrom(options);
  const collapsible = features.collapseButton === false ? false : options.collapsible ?? features.collapseButton ?? preset.collapsible;
  const collapsed = content.collapsed ?? options.defaultCollapsed ?? preset.collapsed;
  const width = ntSidebarLength(options.width);
  const collapsedWidth = ntSidebarLength(options.collapsedWidth);
  return {
    id: options.id ?? 'nt-sidebar',
    variant,
    position: options.position === 'end' ? 'end' : 'start',
    labels: { ...NT_SIDEBAR_DEFAULT_LABELS, ...options.labels },
    ...(brand ? { brand } : {}),
    items: content.items ?? [],
    topItems: content.topItems ?? [],
    bottomItems: content.bottomItems ?? [],
    ...(options.search && features.search !== false ? { search: options.search } : {}),
    // Without a collapse control the variant decides: icons and rail stay a rail, others stay expanded.
    collapsed: collapsible ? collapsed : preset.collapsed,
    collapsible,
    tooltips: features.tooltips !== false,
    regions,
    ...(content.outlets ? { outlets: content.outlets } : {}),
    ...(width ? { width } : {}),
    ...(collapsedWidth ? { collapsedWidth } : {}),
    offcanvasBelow: preset.offcanvas === 'always' ? 'always' : options.offcanvasBelow === undefined ? 'lg' : options.offcanvasBelow,
    ...(options.direction ? { direction: options.direction } : {}),
  };
}
