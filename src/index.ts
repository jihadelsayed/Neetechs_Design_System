export const NEETECHS_UI_PACKAGE = '@neetechs/ui';
export { NEETECHS_UI_VERSION } from './version.js';

export * from './types/index.js';
export * from './behaviors/index.js';
export * from './appearance/index.js';
export * from './localization/index.js';

export type {
  NtHeaderBrand,
  NtHeaderLink,
  NtHeaderAction,
  NtHeaderEntry,
  NtHeaderGroup,
  NtHeaderNavItem,
  NtHeaderIdentity,
  NtHeaderAccount,
  NtHeaderLabels,
  NtHeaderChoice,
  NtHeaderChoiceMenu,
  NtHeaderNotifications,
  NtHeaderConfig,
  NtHeaderSlots,
  NtHeaderActivation,
  NtHeaderNavigation,
  NtHeaderMountOptions,
  NtHeaderController,
  NtHeaderBadge,
  NtHeaderBrandDisplay,
  NtHeaderLogoSize,
  NtHeaderLogoVariants,
  NtHeaderRegion,
  NtHeaderSearch,
  NtHeaderSection,
  NtHeaderSubscription,
  NtHeaderVariant,
} from './shell/header/unified-header.types.js';

export { ntRenderHeader } from './shell/header/unified-header.js';

export { ntMountHeader } from './shell/header/unified-header.controller.js';

export { ntCreateHeaderBrand, NT_HEADER_BRAND_NAME, NT_HEADER_LOGO_URL, type NtHeaderBrandOptions } from './shell/header/unified-header.brand.js';

export { ntRenderHeaderIcon, type NtHeaderIcon } from './shell/header/unified-header.icons.js';

export { NT_ECOSYSTEM_LINKS, ntCreateEcosystemNavigation, type NtEcosystemApp, type NtEcosystemNavigationOptions } from './shell/header/unified-header.ecosystem.js';

export { ntCreateHeaderAccount, type NtHeaderAccountSnapshot, type NtHeaderIdentitySource, type NtHeaderAccountDestination, type NtHeaderAccountOptions } from './shell/header/unified-header.account.js';

export { ntCreateHeaderPreference, type NtHeaderPreferenceOptions } from './shell/header/unified-header.preferences.js';

export { NT_HEADER_VARIANTS, ntIsHeaderVariant, type NtHeaderVariantPreset } from './shell/header/unified-header.variants.js';

export { NT_HEADER_DEFAULT_LABELS, ntCreateHeaderConfig, ntHeaderNavigationRegion, type NtHeaderBrandingOptions, type NtHeaderContent, type NtHeaderFeatures, type NtHeaderOptions } from './shell/header/unified-header.configure.js';

// Language selector: one menu for headers, footers, sign-in pages and settings.
export { NT_LANGUAGE_FILTER_FROM, ntCreateLanguageMenu, ntLocaleHref, ntMountLanguageSelector, ntRenderLanguageSelector, type NtLanguage, type NtLanguageMenuOptions, type NtLanguageSelectorMount, type NtLanguageSelectorMountOptions, type NtLocaleHrefOptions } from './shell/language/language-selector.js';

// Configurable sidebar (Phase 6): built on the nt-sidebar styles, ntCreateSidebar and the navigation engine.
export type { NtConfigurableSidebarOptions, NtSidebarBrand, NtSidebarBrandingOptions, NtSidebarConfig, NtSidebarDensity, NtSidebarFeatures, NtSidebarFilter, NtSidebarIconMode, NtSidebarRailGroups, NtSidebarLabels, NtSidebarPosition, NtSidebarRegion, NtSidebarRegionNames, NtSidebarSearch, NtSidebarStateOptions, NtSidebarStateSnapshot, NtSidebarVariant } from './shell/sidebar/sidebar.types.js';
export { NT_SIDEBAR_VARIANTS, ntIsSidebarVariant, type NtSidebarVariantPreset } from './shell/sidebar/sidebar.variants.js';
export { NT_SIDEBAR_DEFAULT_LABELS, NT_SIDEBAR_REGIONS, ntCreateSidebarConfig, ntSidebarLength, ntSidebarNavigationRegions, type NtSidebarContent, type NtSidebarMenuDefaults } from './shell/sidebar/sidebar.configure.js';
export { ntRenderSidebar, type NtSidebarRenderOptions } from './shell/sidebar/sidebar.render.js';
export { ntCreateSidebarState, type NtSidebarState } from './shell/sidebar/sidebar.state.js';
export { ntMountSidebar, type NtSidebarMount, type NtSidebarMountOptions } from './shell/sidebar/sidebar.mount.js';

// Configurable footer (Phase 7): generated nt-footer markup from the navigation engine.
export type { NtFooterBrand, NtFooterBrandingOptions, NtFooterConfig, NtFooterCopyright, NtFooterFeatures, NtFooterLabels, NtFooterOptions, NtFooterRegion, NtFooterRegionNames, NtFooterSlot, NtFooterVariant } from './shell/footer/footer.types.js';
export { NT_FOOTER_DEFAULT_LABELS, NT_FOOTER_REGIONS, NT_FOOTER_VARIANTS, ntCreateFooterConfig, ntFooterNavigationRegions, ntIsFooterVariant, type NtFooterContent, type NtFooterMenuDefaults } from './shell/footer/footer.configure.js';
export { ntRenderFooter, type NtFooterRenderOptions } from './shell/footer/footer.render.js';
export { ntMountFooter, type NtFooterMount, type NtFooterMountOptions } from './shell/footer/footer.mount.js';

// Application shell (Phase 8): composes header, sidebar and footer; each still works alone.
export type { NtShellConfig, NtShellContentOptions, NtShellContentWidth, NtShellLabels, NtShellLayout, NtShellMount, NtShellMountOptions, NtShellOptions, NtShellScroll, NtShellSlot } from './shell/app-shell/app-shell.types.js';
export { NT_SHELL_DEFAULT_LABELS, NT_SHELL_LAYOUTS, ntCreateShellConfig, ntRenderAppShell, type NtShellLayoutPreset, type NtShellRenderOptions } from './shell/app-shell/app-shell.render.js';
export { ntMountAppShell } from './shell/app-shell/app-shell.controller.js';
