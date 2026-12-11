import type { NtNavItemInput, NtNavRegionMode, NtNavView } from '../../navigation/types.js';
import type { NtAppearanceStorage } from '../../appearance/storage.js';
import type { NtViewportName } from '../../behaviors/viewport.js';

/** Every variant uses one renderer, one controller and the nt-sidebar styles. */
export type NtSidebarVariant = 'standard' | 'compact' | 'icons' | 'collapsible' | 'fixed' | 'floating' | 'drawer' | 'rail' | 'custom';

/** Logical edge: start is left in LTR and right in RTL. */
export type NtSidebarPosition = 'start' | 'end';

/** Independently configurable sidebar regions, in visual order. */
export type NtSidebarRegion = 'brand' | 'top' | 'search' | 'navigation' | 'bottom' | 'footer';

export interface NtSidebarBrand {
  readonly label: string;
  readonly subtitle?: string;
  readonly href?: string;
  /** Let the application router handle the brand link. */
  readonly internal?: boolean;
  /** Logo URL; without one the first letter of the label is shown. */
  readonly logoUrl?: string;
}

export interface NtSidebarLabels {
  /** Accessible name of the sidebar navigation landmark. */
  readonly navigation: string;
  readonly collapse: string;
  readonly expand: string;
  readonly close: string;
  /** Spoken suffix for links that open a new tab. */
  readonly newTab: string;
}

/** Search entry point; the host handles the action (search overlay, command palette). */
export interface NtSidebarSearch {
  readonly label: string;
  readonly action: string;
  readonly shortcut?: string;
}

/** Fully resolved renderer input. Build it with ntCreateSidebarConfig. */
export interface NtSidebarConfig {
  readonly id: string;
  readonly variant: NtSidebarVariant;
  readonly position: NtSidebarPosition;
  readonly labels: NtSidebarLabels;
  readonly brand?: NtSidebarBrand;
  readonly items: readonly NtNavView[];
  readonly topItems: readonly NtNavView[];
  readonly bottomItems: readonly NtNavView[];
  readonly search?: NtSidebarSearch;
  /** Icon rail currently applied. */
  readonly collapsed: boolean;
  /** Render the collapse control. */
  readonly collapsible: boolean;
  readonly tooltips: boolean;
  readonly regions: Readonly<Record<NtSidebarRegion, boolean>>;
  readonly outlets?: Partial<Record<NtSidebarRegion, 'append' | 'replace'>>;
  /** CSS lengths, validated; applied as --nt-sidebar-width and --nt-sidebar-width-collapsed. */
  readonly width?: string;
  readonly collapsedWidth?: string;
  /** Viewport bound below which the sidebar becomes a slide-out drawer; 'always' for the drawer variant, null never. */
  readonly offcanvasBelow: NtViewportName | 'always' | null;
  readonly direction?: 'ltr' | 'rtl';
}

export interface NtSidebarBrandingOptions {
  readonly name?: string;
  readonly subtitle?: string;
  readonly logo?: string | null;
  readonly homeRoute?: string;
}

export interface NtSidebarFeatures {
  readonly branding?: boolean;
  /** The top region: workspace or organization selector and top menus. */
  readonly workspaceSwitcher?: boolean;
  readonly search?: boolean;
  readonly collapseButton?: boolean;
  readonly tooltips?: boolean;
}

/** Developer-facing sidebar configuration. Every field is optional. */
export interface NtConfigurableSidebarOptions {
  readonly id?: string;
  readonly enabled?: boolean;
  readonly variant?: NtSidebarVariant;
  readonly position?: NtSidebarPosition;
  readonly collapsible?: boolean;
  readonly defaultCollapsed?: boolean;
  /** Persist the collapse preference per sidebar id. Default true. */
  readonly rememberState?: boolean;
  readonly width?: string;
  readonly collapsedWidth?: string;
  readonly menuMode?: NtNavRegionMode;
  readonly menus?: readonly NtNavItemInput[];
  readonly topMenus?: readonly NtNavItemInput[];
  readonly bottomMenus?: readonly NtNavItemInput[];
  readonly branding?: NtSidebarBrandingOptions;
  readonly search?: NtSidebarSearch;
  readonly features?: NtSidebarFeatures;
  readonly regions?: Partial<Record<NtSidebarRegion, boolean>>;
  readonly labels?: Partial<NtSidebarLabels>;
  readonly direction?: 'ltr' | 'rtl';
  /** Viewport bound below which the sidebar is a drawer. Default 'lg' (64rem). */
  readonly offcanvasBelow?: NtViewportName | null;
  /** Viewport bound below which the rail applies automatically (not persisted). Default none. */
  readonly autoCollapseBelow?: NtViewportName | null;
  /** Close the drawer after navigation. Default true. */
  readonly closeOnNavigate?: boolean;
}

/** Engine region names a sidebar reads. */
export interface NtSidebarRegionNames {
  readonly main: string;
  readonly top: string;
  readonly bottom: string;
}

export interface NtSidebarStateOptions {
  /** Preference storage (the appearance storage adapters fit). Null or omitted: memory only. */
  readonly storage?: NtAppearanceStorage | null;
  /** Unique per sidebar instance and application. */
  readonly storageKey?: string | null;
  readonly defaultCollapsed?: boolean;
}

export interface NtSidebarStateSnapshot {
  /** The user's collapse preference. */
  readonly collapsed: boolean;
  /** Collapsed by a viewport rule; not persisted. */
  readonly autoCollapsed: boolean;
  /** Temporarily expanded while collapsed. */
  readonly peek: boolean;
  /** Drawer open (off-canvas only). */
  readonly open: boolean;
  /** The rail is applied: (collapsed or autoCollapsed) and not peeking. */
  readonly rail: boolean;
}
