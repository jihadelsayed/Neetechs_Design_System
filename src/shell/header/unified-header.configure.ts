import type { NtNavItemInput, NtNavRegionConfig, NtNavRegionMode } from '../../navigation/types.js';
import { NT_HEADER_BRAND_NAME, NT_HEADER_LOGO_URL } from './unified-header.brand.js';
import type {
  NtHeaderAccount,
  NtHeaderBrand,
  NtHeaderBrandDisplay,
  NtHeaderChoiceMenu,
  NtHeaderConfig,
  NtHeaderEntry,
  NtHeaderGroup,
  NtHeaderLabels,
  NtHeaderLogoSize,
  NtHeaderLogoVariants,
  NtHeaderNavItem,
  NtHeaderNotifications,
  NtHeaderRegion,
  NtHeaderSearch,
  NtHeaderSlots,
  NtHeaderVariant,
} from './unified-header.types.js';
import { NT_HEADER_VARIANTS, ntIsHeaderVariant } from './unified-header.variants.js';

/** English defaults so a header renders without a label object. Localized apps pass their own. */
export const NT_HEADER_DEFAULT_LABELS: NtHeaderLabels = Object.freeze({
  primaryNavigation: 'Main navigation',
  mobileNavigation: 'Site navigation',
  openNavigation: 'Open navigation',
  closeNavigation: 'Close navigation',
  account: 'Account',
  accountLoading: 'Checking account',
  help: 'Help',
  settings: 'Settings',
  newTab: 'opens in a new tab',
  more: 'More',
});

export interface NtHeaderBrandingOptions {
  /** Application name. Omit for the Neetechs brand itself. */
  readonly name?: string;
  readonly subtitle?: string;
  /** Logo URL, or null for no logo. Omitted: the Neetechs logo when platform branding is shown. */
  readonly logo?: string | null;
  readonly logoVariants?: NtHeaderLogoVariants;
  readonly logoWidth?: number;
  readonly logoHeight?: number;
  readonly logoSize?: NtHeaderLogoSize;
  readonly display?: NtHeaderBrandDisplay;
  /** Where the brand links. Paths starting with "/" go through the application router. */
  readonly homeRoute?: string;
  /** Show "Neetechs" platform branding beside the application name. Default true. */
  readonly showNeetechsBrand?: boolean;
}

export interface NtHeaderFeatures {
  readonly search?: boolean;
  readonly themeSwitcher?: boolean;
  readonly languageSelector?: boolean;
  readonly notifications?: boolean;
  readonly appSwitcher?: boolean;
  /** Account area. true without a supplied account renders the loading state, never a guest guess. */
  readonly authentication?: boolean;
  readonly help?: boolean;
  readonly settings?: boolean;
  readonly actions?: boolean;
}

/** Developer-facing header configuration. Every field is optional. */
export interface NtHeaderOptions {
  readonly id?: string;
  readonly enabled?: boolean;
  readonly variant?: NtHeaderVariant;
  readonly position?: 'static' | 'sticky' | 'fixed' | 'embedded';
  readonly branding?: NtHeaderBrandingOptions;
  /** Composition with default menus, as in every navigation region. */
  readonly menuMode?: NtNavRegionMode;
  readonly menus?: readonly NtNavItemInput[];
  readonly features?: NtHeaderFeatures;
  readonly regions?: Partial<Record<NtHeaderRegion, boolean>>;
  readonly labels?: Partial<NtHeaderLabels>;
  readonly direction?: 'ltr' | 'rtl';
}

/**
 * Runtime content from the application: resolved navigation, verified account
 * state and preference menus. The builder never invents any of it.
 */
export interface NtHeaderContent {
  readonly navigation?: readonly NtHeaderNavItem[];
  readonly account?: NtHeaderAccount;
  readonly appearance?: NtHeaderChoiceMenu;
  readonly language?: NtHeaderChoiceMenu;
  readonly notifications?: NtHeaderNotifications;
  readonly appSwitcher?: NtHeaderGroup;
  readonly search?: NtHeaderSearch;
  readonly help?: NtHeaderGroup;
  readonly settings?: NtHeaderEntry;
  readonly actions?: readonly NtHeaderEntry[];
  readonly slots?: NtHeaderSlots;
}

function brandFrom(options: NtHeaderBrandingOptions = {}): NtHeaderBrand {
  const platform = options.showNeetechsBrand !== false;
  const name = options.name?.trim();
  const logoUrl = options.logo === undefined ? (platform ? NT_HEADER_LOGO_URL : undefined) : options.logo ?? undefined;
  const home = options.homeRoute ?? '/';
  return {
    label: name || NT_HEADER_BRAND_NAME,
    href: home,
    internal: home.startsWith('/') && !home.startsWith('//'),
    ...(logoUrl ? { logoUrl } : {}),
    ...(options.subtitle ? { subtitle: options.subtitle } : {}),
    ...(options.display ? { display: options.display } : {}),
    ...(options.logoVariants ? { logoVariants: options.logoVariants } : {}),
    ...(options.logoWidth ? { logoWidth: options.logoWidth } : {}),
    ...(options.logoHeight ? { logoHeight: options.logoHeight } : {}),
    ...(options.logoSize ? { logoSize: options.logoSize } : {}),
    ...(platform && name && name !== NT_HEADER_BRAND_NAME ? { platformLabel: NT_HEADER_BRAND_NAME } : {}),
  };
}

/** Header region configuration for the navigation engine (composition, validation, routing live there). */
export function ntHeaderNavigationRegion(options: NtHeaderOptions, defaults: readonly NtNavItemInput[] = []): NtNavRegionConfig {
  return {
    defaults,
    ...(options.menuMode ? { menuMode: options.menuMode } : {}),
    ...(options.menus ? { menus: options.menus } : {}),
  };
}

/**
 * Resolves developer options and runtime content into the renderer's
 * NtHeaderConfig. Returns null when the header is disabled. A feature that is
 * off removes its content; a feature that is on renders only supplied content.
 */
export function ntCreateHeaderConfig(options: NtHeaderOptions = {}, content: NtHeaderContent = {}): NtHeaderConfig | null {
  if (options.enabled === false) return null;
  const variant = ntIsHeaderVariant(options.variant) ? options.variant : 'dashboard';
  const preset = NT_HEADER_VARIANTS[variant];
  const features = options.features ?? {};
  const allow = (feature: keyof NtHeaderFeatures): boolean => features[feature] !== false;
  const position = options.position === 'static' ? 'standard' : options.position ?? preset.presentation;
  const account = allow('authentication')
    ? content.account ?? (features.authentication === true ? ({ state: 'loading' } as const) : undefined)
    : undefined;
  const regions = { ...preset.regions, ...options.regions };
  const labels: NtHeaderLabels = { ...NT_HEADER_DEFAULT_LABELS, ...options.labels };
  return {
    id: options.id ?? 'nt-header',
    brand: brandFrom(options.branding),
    navigation: content.navigation ?? [],
    labels,
    variant,
    presentation: position,
    regions,
    ...(options.direction ? { direction: options.direction } : {}),
    ...(account ? { account } : {}),
    ...(allow('themeSwitcher') && content.appearance ? { appearance: content.appearance } : {}),
    ...(allow('languageSelector') && content.language ? { language: content.language } : {}),
    ...(allow('notifications') && content.notifications ? { notifications: content.notifications } : {}),
    ...(allow('appSwitcher') && content.appSwitcher ? { appSwitcher: content.appSwitcher } : {}),
    ...(allow('search') && content.search ? { search: content.search } : {}),
    ...(allow('help') && content.help ? { help: content.help } : {}),
    ...(allow('settings') && content.settings ? { settings: content.settings } : {}),
    ...(allow('actions') && content.actions?.length ? { actions: content.actions } : {}),
    ...(content.slots ? { slots: content.slots } : {}),
  };
}
