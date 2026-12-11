import { ntAppearancePresentation, ntSerializeAppearanceStyle } from './presentation.js';
import { normalizeAppearancePreference } from './preference.js';
import type { NtAppearanceConfig, NtAppearanceIssue, NtAppearancePreference, NtResolvedTheme } from './types.js';
import { ntValidateAppearanceConfig } from './validation.js';

export interface NtAppearanceRootOptions {
  /** The user's stored preference when the server knows it (MyAccount, cookie). */
  readonly preference?: NtAppearancePreference | null;
  /** Rendered theme when the preference is 'system' (the server cannot see the OS). Default dark. */
  readonly fallbackResolved?: NtResolvedTheme;
}

export interface NtAppearanceRoot {
  /** Attributes for the <html> element. Values are already safe to serialize. */
  readonly attributes: Readonly<Record<string, string>>;
  /** Value for the <html> style attribute; empty when nothing is customized. */
  readonly style: string;
  readonly issues: readonly NtAppearanceIssue[];
}

/**
 * Deterministic root attributes for server rendering. Uses only the
 * configuration and the preference the server was given, never browser
 * APIs, so the same input always yields the same markup. The inline
 * bootstrap script then corrects system-dependent values before first paint.
 */
export function ntRenderAppearanceRoot(config: NtAppearanceConfig = {}, options: NtAppearanceRootOptions = {}): NtAppearanceRoot {
  const { value: settings, issues } = ntValidateAppearanceConfig(config);
  const fallback: NtResolvedTheme = options.fallbackResolved === 'light' ? 'light' : 'dark';
  const custom = settings.themes.find((theme) => theme.id === settings.theme) ?? null;
  const stored = normalizeAppearancePreference(options.preference ?? null);
  const configuredTheme: Pick<NtAppearancePreference, 'theme' | 'highContrast'> = {
    theme: custom ? custom.base : settings.theme === 'light' || settings.theme === 'dark' ? (settings.theme as NtResolvedTheme) : 'system',
    highContrast: settings.theme === 'high-contrast' ? true : 'system',
  };

  const base: NtAppearancePreference = stored ?? {
    ...configuredTheme,
    accent: settings.accent,
    density: settings.density,
    reduceMotion: 'system',
  };
  // A locked theme ignores the stored theme choice but keeps accent, density and motion.
  const preference: NtAppearancePreference = settings.allowThemeSwitching ? base : { ...base, ...configuredTheme };
  const resolved = preference.theme === 'system' ? fallback : preference.theme;
  const highContrast = preference.highContrast === true;
  const appliedCustom = custom && !highContrast && preference.theme === custom.base ? custom : null;

  const presentation = ntAppearancePresentation({ customTheme: appliedCustom, branding: settings.branding, highContrast });
  const attributes: Record<string, string> = {
    'data-nt-theme': resolved,
    'data-nt-theme-preference': preference.theme,
    'data-nt-accent': preference.accent,
    'data-nt-density': preference.density,
    'data-nt-contrast': highContrast ? 'high' : 'normal',
    'data-nt-motion': preference.reduceMotion === true ? 'reduced' : 'full',
  };
  for (const [name, value] of Object.entries(presentation.attributes)) {
    if (value !== null) attributes[name] = value;
  }
  return { attributes, style: ntSerializeAppearanceStyle(presentation.properties), issues };
}
