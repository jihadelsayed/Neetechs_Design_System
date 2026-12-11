/**
 * Stored appearance preference. Persisted by the Django backend and edited
 * in MyAccount. The shared package only bootstraps, resolves and applies it.
 */
export type NtThemePreference = 'system' | 'light' | 'dark';
export type ThemePreference = NtThemePreference;

/**
 * Theme actually rendered on the document. `system` always resolves to one
 * of these before touching the DOM.
 */
export type NtResolvedTheme = 'light' | 'dark';
export type ResolvedTheme = NtResolvedTheme;

export type NtAccentPreference =
  | 'orange'
  | 'blue'
  | 'green'
  | 'purple'
  | 'neutral';

export type NtDensityPreference = 'compact' | 'comfortable' | 'spacious';

export type NtSystemPreference = boolean | 'system';
export type NtContrastMode = 'normal' | 'high';
export type NtMotionMode = 'full' | 'reduced';

export interface NtAppearancePreference {
  theme: NtThemePreference;
  accent: NtAccentPreference;
  density: NtDensityPreference;
  reduceMotion?: NtSystemPreference;
  highContrast?: NtSystemPreference;
}

export interface NtResolvedAppearance {
  theme: NtResolvedTheme;
  accent: NtAccentPreference;
  density: NtDensityPreference;
  contrast: NtContrastMode;
  motion: NtMotionMode;
  forcedColors: boolean;
}

/**
 * Where the currently applied preference came from, in source-of-truth
 * order: backend > cookie > cache > system > default.
 */
export type ThemeSource = 'backend' | 'cookie' | 'cache' | 'system' | 'default';

export interface ResolvedThemeState {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  source: ThemeSource;
}

export interface NtResolvedAppearanceState {
  preference: NtAppearancePreference;
  resolved: NtResolvedAppearance;
  source: ThemeSource;
}

/* ------------------------------------------------------------------------ *
 * Appearance manager (createAppearanceManager)
 * ------------------------------------------------------------------------ */

/** Built-in theme choices a user can pick. */
export type NtBuiltInThemeChoice = 'system' | 'light' | 'dark' | 'high-contrast';

/**
 * A theme a user can pick: a built-in choice or the id of a registered custom
 * theme. Custom ids use lowercase letters, digits and hyphens.
 */
export type NtThemeChoice = NtBuiltInThemeChoice | (string & {});

/**
 * A custom theme: a light or dark base plus semantic token overrides.
 * Definitions are data only. Values are validated; anything that could load
 * resources or break out of a declaration (url(), expression(), braces,
 * semicolons, angle brackets, backslashes) is rejected.
 */
export interface NtThemeDefinition {
  readonly id: string;
  readonly label: string;
  readonly base: NtResolvedTheme;
  /** Semantic or component tokens, for example `{ '--nt-bg-app': '#101418' }`. */
  readonly tokens: Readonly<Record<string, string>>;
}

/** Corner style preset or an exact multiplier for --nt-radius-scale. */
export type NtRadiusStyle = 'none' | 'small' | 'medium' | 'large' | number;

/** Application branding mapped onto the Phase 2 customization contract. */
export interface NtBrandingConfig {
  /** Sets --nt-brand-primary and enables data-nt-brand. Opaque hex or rgb(). */
  readonly primaryColor?: string;
  /** Sets --nt-brand-primary-contrast (text on the primary). Default white. */
  readonly primaryContrastColor?: string;
  /** Sets --nt-brand-accent (highlight role). */
  readonly accentColor?: string;
  /** Sets --nt-font-sans. */
  readonly fontFamily?: string;
  /** Sets --nt-font-heading. */
  readonly headingFontFamily?: string;
  /** Sets data-nt-radius (preset) or --nt-radius-scale (number 0 to 3). */
  readonly borderRadius?: NtRadiusStyle;
}

export interface NtAppearancePersistenceConfig {
  /** Default true. False keeps every choice in memory only. */
  readonly enabled?: boolean;
  /** Key for the manager record (custom theme and branding). */
  readonly storageKey?: string;
  /**
   * Storage adapter. Default: localStorage when available. Use
   * ntCreateMemoryAppearanceStorage() for tests and embedded apps, or supply
   * any getItem/setItem/removeItem object (session storage, an app store).
   */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

export interface NtAppearanceConfig {
  /** Initial choice when nothing is stored. Default 'system'. */
  readonly theme?: NtThemeChoice;
  /** Default true. False locks the configured theme and hides switchers. */
  readonly allowThemeSwitching?: boolean;
  /** Choices offered to users, in order. Default: built-ins plus registered themes. */
  readonly availableThemes?: readonly NtThemeChoice[];
  /** Custom themes registered at startup. */
  readonly themes?: readonly NtThemeDefinition[];
  readonly accent?: NtAccentPreference;
  readonly density?: NtDensityPreference;
  readonly branding?: NtBrandingConfig;
  readonly persistence?: NtAppearancePersistenceConfig;
}

export type NtAppearanceIssueCode =
  | 'invalid-theme-choice'
  | 'unavailable-theme-choice'
  | 'invalid-theme-definition'
  | 'duplicate-theme-id'
  | 'reserved-theme-id'
  | 'invalid-token-name'
  | 'unsafe-token-value'
  | 'invalid-accent'
  | 'invalid-density'
  | 'invalid-color'
  | 'invalid-font-family'
  | 'invalid-radius'
  | 'invalid-storage-key'
  | 'low-brand-contrast';

/** A validation finding. Errors drop the offending value; warnings keep it. */
export interface NtAppearanceIssue {
  readonly code: NtAppearanceIssueCode;
  readonly severity: 'error' | 'warning';
  readonly path: string;
  readonly message: string;
}

export interface NtAppearanceThemeOption {
  readonly id: NtThemeChoice;
  readonly label: string;
  readonly kind: 'built-in' | 'custom';
  /** Resolved base when known: light, dark, or null for system. */
  readonly base: NtResolvedTheme | null;
}

export interface NtAppearanceManagerState {
  /** The user's choice, including high contrast and custom theme ids. */
  readonly theme: NtThemeChoice;
  /** The underlying controller state (theme, accent, density, contrast, motion). */
  readonly appearance: NtResolvedAppearanceState;
  /** The applied custom theme, or null. Null under high contrast and forced colors. */
  readonly customTheme: NtThemeDefinition | null;
  readonly branding: NtBrandingConfig;
  readonly allowThemeSwitching: boolean;
  readonly availableThemes: readonly NtAppearanceThemeOption[];
}
