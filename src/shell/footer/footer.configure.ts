import type { NtNavItemInput, NtNavRegionConfig, NtNavView } from '../../navigation/types.js';
import type { NtFooterConfig, NtFooterLabels, NtFooterOptions, NtFooterRegion, NtFooterRegionNames, NtFooterSlot, NtFooterVariant } from './footer.types.js';

/** English defaults; localized applications pass their own labels. */
export const NT_FOOTER_DEFAULT_LABELS: NtFooterLabels = Object.freeze({
  navigation: 'Footer',
  social: 'Social media',
  legal: 'Legal',
  newTab: 'opens in a new tab',
});

/** Default engine region names. Give each footer instance its own names to keep menus independent. */
export const NT_FOOTER_REGIONS: NtFooterRegionNames = Object.freeze({ main: 'footer', legal: 'footer-legal', social: 'footer-social' });

const ALL: Readonly<Record<NtFooterRegion, boolean>> = { brand: true, social: true, navigation: true, copyright: true, legal: true };

/**
 * Variants are presets over one renderer: default regions and a modifier
 * class (nt-footer--<variant>). compact keeps only the bottom bar; minimal
 * drops the columns and social links but keeps the brand. marketing is the
 * full public-site footer; workspace is one quiet line for signed-in
 * applications; hidden renders nothing.
 */
export const NT_FOOTER_VARIANTS: Readonly<Record<NtFooterVariant, Readonly<Record<NtFooterRegion, boolean>>>> = Object.freeze({
  standard: ALL,
  raised: ALL,
  compact: { brand: false, social: false, navigation: false, copyright: true, legal: true },
  marketing: ALL,
  workspace: { brand: false, social: false, navigation: false, copyright: true, legal: true },
  hidden: { brand: false, social: false, navigation: false, copyright: false, legal: false },
  minimal: { brand: true, social: false, navigation: false, copyright: true, legal: true },
  custom: ALL,
});

export function ntIsFooterVariant(value: unknown): value is NtFooterVariant {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NT_FOOTER_VARIANTS, value);
}

export interface NtFooterMenuDefaults {
  readonly main?: readonly NtNavItemInput[];
  readonly legal?: readonly NtNavItemInput[];
  readonly social?: readonly NtNavItemInput[];
}

/**
 * Navigation engine regions for a footer: columns compose menus with
 * menuMode (append when menus are given without one); legal and social
 * menus append to their defaults.
 */
export function ntFooterNavigationRegions(
  options: NtFooterOptions,
  defaults: NtFooterMenuDefaults = {},
  names: NtFooterRegionNames = NT_FOOTER_REGIONS,
): Record<string, NtNavRegionConfig> {
  return {
    [names.main]: { defaults: defaults.main ?? [], menuMode: options.menuMode ?? (options.menus ? 'append' : 'default'), ...(options.menus ? { menus: options.menus } : {}) },
    [names.legal]: { defaults: defaults.legal ?? [], menuMode: 'append', ...(options.legalMenus ? { menus: options.legalMenus } : {}) },
    [names.social]: { defaults: defaults.social ?? [], menuMode: 'append', ...(options.socialMenus ? { menus: options.socialMenus } : {}) },
  };
}

export interface NtFooterContent {
  readonly columns?: readonly NtNavView[];
  readonly legal?: readonly NtNavView[];
  readonly social?: readonly NtNavView[];
  readonly outlets?: Partial<Record<NtFooterSlot, 'append' | 'replace'>>;
}

/** Resolves options and runtime content into renderer input; null when disabled. */
export function ntCreateFooterConfig(options: NtFooterOptions = {}, content: NtFooterContent = {}): NtFooterConfig | null {
  if (options.enabled === false || options.variant === 'hidden') return null;
  const variant = ntIsFooterVariant(options.variant) ? options.variant : 'standard';
  const features = options.features ?? {};
  const regions: Record<NtFooterRegion, boolean> = { ...NT_FOOTER_VARIANTS[variant], ...options.regions };
  for (const region of Object.keys(ALL) as NtFooterRegion[]) {
    const feature = region === 'brand' ? features.branding : features[region];
    if (feature === false) regions[region] = false;
  }
  const name = options.branding?.name?.trim();
  const home = options.branding?.homeRoute ?? '/';
  const holder = options.copyright?.holder?.trim();
  return {
    id: options.id ?? 'nt-footer',
    variant,
    labels: { ...NT_FOOTER_DEFAULT_LABELS, ...options.labels },
    ...(name
      ? {
          brand: {
            label: name,
            href: home,
            internal: home.startsWith('/') && !home.startsWith('//'),
            ...(options.branding?.tagline ? { tagline: options.branding.tagline } : {}),
            ...(options.branding?.logo ? { logoUrl: options.branding.logo } : {}),
          },
        }
      : {}),
    columns: content.columns ?? [],
    legal: content.legal ?? [],
    social: content.social ?? [],
    ...(holder ? { copyright: { ...options.copyright, holder } } : {}),
    regions,
    ...(content.outlets ? { outlets: content.outlets } : {}),
    ...(options.direction ? { direction: options.direction } : {}),
  };
}
