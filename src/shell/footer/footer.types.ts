import type { NtNavItemInput, NtNavRegionMode, NtNavView } from '../../navigation/types.js';

/** Every variant uses one renderer and the existing nt-footer styles. */
export type NtFooterVariant = 'standard' | 'compact' | 'raised' | 'minimal' | 'marketing' | 'workspace' | 'hidden' | 'custom';

/**
 * Independently configurable footer regions: brand (logo, name, tagline),
 * social links, navigation columns, copyright and legal links.
 */
export type NtFooterRegion = 'brand' | 'social' | 'navigation' | 'copyright' | 'legal';

/** Slot outlets for framework content: start (brand column), end (after the columns), bottom (bottom bar). */
export type NtFooterSlot = 'start' | 'end' | 'bottom';

export interface NtFooterBrand {
  readonly label: string;
  readonly tagline?: string;
  readonly href?: string;
  /** Let the application router handle the brand link. */
  readonly internal?: boolean;
  readonly logoUrl?: string;
}

export interface NtFooterLabels {
  /** Accessible name of the footer navigation landmark. */
  readonly navigation: string;
  readonly social: string;
  readonly legal: string;
  /** Spoken suffix for links that open a new tab. */
  readonly newTab: string;
}

/** "© {year} {holder}". The year is never computed, so server and browser output match. */
export interface NtFooterCopyright {
  readonly holder: string;
  readonly year?: number | string;
  /** Free text after the holder, for example "All rights reserved." */
  readonly notice?: string;
}

/** Fully resolved renderer input. Build it with ntCreateFooterConfig. */
export interface NtFooterConfig {
  readonly id: string;
  readonly variant: NtFooterVariant;
  readonly labels: NtFooterLabels;
  readonly brand?: NtFooterBrand;
  /** Top-level groups and sections become columns; loose entries share one column. */
  readonly columns: readonly NtNavView[];
  readonly legal: readonly NtNavView[];
  readonly social: readonly NtNavView[];
  readonly copyright?: NtFooterCopyright;
  readonly regions: Readonly<Record<NtFooterRegion, boolean>>;
  readonly outlets?: Partial<Record<NtFooterSlot, 'append' | 'replace'>>;
  readonly direction?: 'ltr' | 'rtl';
}

export interface NtFooterBrandingOptions {
  readonly name?: string;
  readonly tagline?: string;
  readonly logo?: string | null;
  readonly homeRoute?: string;
}

export interface NtFooterFeatures {
  readonly branding?: boolean;
  readonly social?: boolean;
  readonly navigation?: boolean;
  readonly copyright?: boolean;
  readonly legal?: boolean;
}

/** Developer-facing footer configuration. Every field is optional. */
export interface NtFooterOptions {
  readonly id?: string;
  readonly enabled?: boolean;
  readonly variant?: NtFooterVariant;
  readonly menuMode?: NtNavRegionMode;
  /** Columns: groups or sections with links. */
  readonly menus?: readonly NtNavItemInput[];
  readonly legalMenus?: readonly NtNavItemInput[];
  /** Social links; the icon names an icon in the navigation icon registry. */
  readonly socialMenus?: readonly NtNavItemInput[];
  readonly branding?: NtFooterBrandingOptions;
  readonly copyright?: NtFooterCopyright;
  readonly features?: NtFooterFeatures;
  readonly regions?: Partial<Record<NtFooterRegion, boolean>>;
  readonly labels?: Partial<NtFooterLabels>;
  readonly direction?: 'ltr' | 'rtl';
}

/** Engine region names a footer reads. */
export interface NtFooterRegionNames {
  readonly main: string;
  readonly legal: string;
  readonly social: string;
}
