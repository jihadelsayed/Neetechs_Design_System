export type {
  NtAccentPreference,
  NtAppearancePreference,
  NtContrastMode,
  NtDensityPreference,
  NtMotionMode,
  NtResolvedAppearance,
  NtResolvedAppearanceState,
  NtResolvedTheme,
  NtSystemPreference,
  NtThemePreference,
  ResolvedTheme,
  ResolvedThemeState,
  ThemePreference,
  ThemeSource,
  NtAppearanceConfig,
  NtAppearanceIssue,
  NtAppearanceIssueCode,
  NtAppearanceManagerState,
  NtAppearancePersistenceConfig,
  NtAppearanceThemeOption,
  NtBrandingConfig,
  NtBuiltInThemeChoice,
  NtRadiusStyle,
  NtThemeChoice,
  NtThemeDefinition,
} from './types.js';

export {
  NT_DEFAULT_APPEARANCE_PREFERENCE,
  appearanceFromTheme,
  normalizeAccentPreference,
  normalizeAppearancePreference,
  normalizeDensityPreference,
  normalizeSystemPreference,
  normalizeThemePreference,
  resolveTheme,
} from './preference.js';

export {
  NT_THEME_COOKIE_NAME,
  createAppearanceCookie,
  readAppearanceCookie,
  readThemeCookie,
  serializeAppearanceCookieValue,
} from './cookie.js';
export type { NtAppearanceCookieOptions } from './cookie.js';

export {
  NT_APPEARANCE_CACHE_KEY,
  NT_LEGACY_THEME_CACHE_KEYS,
  NT_THEME_CACHE_KEY,
  clearAppearanceCache,
  clearThemeCache,
  getDefaultThemeStorage,
  migrateLegacyThemeCache,
  readAppearanceCache,
  readThemeCache,
  writeAppearanceCache,
  writeThemeCache,
} from './cache.js';
export type { MigrateLegacyThemeCacheOptions, ThemeStorage } from './cache.js';

export {
  NT_ACCENT_ATTRIBUTE,
  NT_APPEARANCE_MEDIA_QUERIES,
  NT_CONTRAST_ATTRIBUTE,
  NT_DENSITY_ATTRIBUTE,
  NT_MOTION_ATTRIBUTE,
  NT_THEME_ATTRIBUTE,
  NT_THEME_DEFAULT_RESOLVED,
  NT_THEME_PREFERENCE_ATTRIBUTE,
  applyAppearanceToDocument,
  applyThemeToDocument,
  bootstrapNeetechsAppearance,
  bootstrapNeetechsTheme,
  createAppearanceController,
  createThemeController,
} from './theme-controller.js';
export type {
  AppearanceChangeListener,
  AppearanceController,
  AppearanceControllerOptions,
  BootstrapAppearanceOptions,
  BootstrapThemeOptions,
  MatchMediaRef,
  SetPreferenceOptions,
  ThemeChangeListener,
  ThemeController,
  ThemeControllerOptions,
} from './theme-controller.js';

export {
  ntApplyInlineAppearance,
  ntAppearanceBootstrapScript,
} from './inline-bootstrap.js';
export type { NtAppearanceBootstrapScriptOptions, NtInlineAppearanceExtras } from './inline-bootstrap.js';

export {
  NT_BRAND_CONTRAST_CANVASES,
  NT_CONTRAST_NON_TEXT,
  NT_CONTRAST_TEXT_AA,
  ntCheckBrandContrast,
  ntContrastRatio,
  ntParseColor,
  ntRelativeLuminance,
} from './contrast.js';
export type {
  NtBrandContrastIssue,
  NtBrandContrastOptions,
  NtBrandContrastReport,
  NtRgb,
} from './contrast.js';

export {
  NT_APPEARANCE_RECORD_KEY,
  NT_BUILT_IN_THEME_CHOICES,
  ntIsBuiltInThemeChoice,
  ntIsSafeTokenValue,
  ntIsValidThemeId,
  ntValidateAppearanceConfig,
  ntValidateBranding,
  ntValidateThemeDefinition,
} from './validation.js';
export type { NtNormalizedAppearanceConfig, NtValidationResult } from './validation.js';

export {
  NT_BRAND_ATTRIBUTE,
  NT_CUSTOM_THEME_ATTRIBUTE,
  NT_RADIUS_ATTRIBUTE,
  ntApplyAppearancePresentation,
  ntAppearancePresentation,
  ntSerializeAppearanceStyle,
} from './presentation.js';
export type { NtAppearancePresentation, NtAppearancePresentationInput } from './presentation.js';

export {
  ntClearAppearanceRecord,
  ntCreateMemoryAppearanceStorage,
  ntGetLocalAppearanceStorage,
  ntReadAppearanceRecord,
  ntWriteAppearanceRecord,
} from './storage.js';
export type { NtAppearanceRecord, NtAppearanceStorage } from './storage.js';

export { NT_THEME_CHOICE_LABELS, createAppearanceManager } from './manager.js';
export type {
  NtAppearanceManager,
  NtAppearanceManagerListener,
  NtAppearanceManagerOptions,
  NtSetBrandingOptions,
} from './manager.js';

export { ntRenderAppearanceRoot } from './server.js';
export type { NtAppearanceRoot, NtAppearanceRootOptions } from './server.js';

/*
 * nt-prefixed names (F-08). The unprefixed names above remain supported for
 * existing consumers; new code should prefer these.
 */
export {
  applyAppearanceToDocument as ntApplyAppearanceToDocument,
  bootstrapNeetechsAppearance as ntBootstrapAppearance,
  createAppearanceController as ntCreateAppearanceController,
} from './theme-controller.js';
export { createAppearanceManager as ntCreateAppearanceManager } from './manager.js';
export {
  normalizeAppearancePreference as ntNormalizeAppearancePreference,
  normalizeThemePreference as ntNormalizeThemePreference,
  resolveTheme as ntResolveTheme,
} from './preference.js';
export {
  createAppearanceCookie as ntCreateAppearanceCookie,
  readAppearanceCookie as ntReadAppearanceCookie,
} from './cookie.js';
export {
  clearAppearanceCache as ntClearAppearanceCache,
  readAppearanceCache as ntReadAppearanceCache,
  writeAppearanceCache as ntWriteAppearanceCache,
} from './cache.js';

export {
  NT_APPEARANCE_CONTROL_LABELS,
  NT_APPEARANCE_PANEL_SECTIONS,
  ntAppearanceControlLabels,
  ntAppearanceHeaderMenu,
  ntDescribeBrandContrast,
  ntHandleAppearanceHeaderAction,
  ntMountAppearanceControls,
  ntRenderAccentSelector,
  ntRenderAppearanceIcon,
  ntRenderAppearancePanel,
  ntRenderAppearancePreview,
  ntRenderAppearanceReset,
  ntRenderBrandColorControls,
  ntRenderDensitySelector,
  ntRenderThemeCards,
  ntRenderThemeMenu,
  ntRenderThemeSwitcher,
} from './controls.js';
export type {
  NtAppearanceControlLabels,
  NtAppearanceControlOptions,
  NtAppearanceControlsController,
  NtAppearanceIcon,
  NtAppearanceLabelsInput,
  NtAppearancePanelOptions,
  NtAppearancePanelSection,
  NtMountAppearanceControlsOptions,
} from './controls.js';
