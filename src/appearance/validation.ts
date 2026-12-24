import { ntParseColor } from './contrast.js';
import { normalizeAccentPreference, normalizeDensityPreference } from './preference.js';
import type {
  NtAppearanceConfig,
  NtAppearanceIssue,
  NtAppearanceIssueCode,
  NtBrandingConfig,
  NtBuiltInThemeChoice,
  NtRadiusStyle,
  NtThemeChoice,
  NtThemeDefinition,
} from './types.js';

/**
 * Pure validation for appearance configuration. Nothing here touches the DOM
 * or storage, so it runs in SSR, build scripts and unit tests. Every
 * function returns the safe subset of its input plus the issues found, so a
 * bad value degrades to a default instead of throwing.
 */

export const NT_BUILT_IN_THEME_CHOICES: readonly NtBuiltInThemeChoice[] = Object.freeze([
  'system',
  'light',
  'dark',
  'high-contrast',
]);

const THEME_ID = /^[a-z][a-z0-9-]{0,39}$/;
const TOKEN_NAME = /^--nt-[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Primitive tokens are not a theme surface: overriding them changes every theme. */
const PRIMITIVE_TOKEN = /^--nt-(?:color|space|shadow)-/;
/** Brand inputs belong to branding, not themes, so precedence stays defined. */
const BRAND_INPUT_TOKEN = /^--nt-brand-(?:primary|primary-contrast|accent)$/;
/**
 * Characters that could end a declaration, a rule, an HTML attribute or an
 * element, or start an at-rule or escape sequence. Values that pass contain
 * none of them, so they are safe inside a double-quoted style attribute.
 */
const UNSAFE_CHARACTERS = /[;{}<>\\"&@]|javascript:/i;
/**
 * CSS functions a token value may call. Every other function is rejected,
 * including all that can load a resource (url, image-set, cross-fade, image,
 * src, element, paint) or run script (expression).
 */
const SAFE_FUNCTIONS = new Set([
  'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix',
  'var', 'calc', 'min', 'max', 'clamp', 'round', 'mod', 'rem', 'abs', 'sign',
]);
const FUNCTION_CALL = /([a-z-]*)\s*\(/gi;
/** Font stacks quote names with single quotes; double quotes are rejected (attribute safety). */
const FONT_FAMILY = /^[\p{L}\p{N} ,'_.-]{1,200}$/u;
const MAX_TOKENS = 200;
const MAX_VALUE_LENGTH = 200;

export function ntIsBuiltInThemeChoice(value: unknown): value is NtBuiltInThemeChoice {
  return typeof value === 'string' && (NT_BUILT_IN_THEME_CHOICES as readonly string[]).includes(value);
}

export function ntIsValidThemeId(value: unknown): value is string {
  return typeof value === 'string' && THEME_ID.test(value) && !ntIsBuiltInThemeChoice(value);
}

/** A token value is safe when it is a short declaration value with no escape hatch. */
export function ntIsSafeTokenValue(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() === '' || value.length > MAX_VALUE_LENGTH || UNSAFE_CHARACTERS.test(value)) {
    return false;
  }
  for (const match of value.matchAll(FUNCTION_CALL)) {
    if (!SAFE_FUNCTIONS.has((match[1] ?? '').toLowerCase())) return false;
  }
  return true;
}

function issue(code: NtAppearanceIssueCode, path: string, message: string, severity: 'error' | 'warning' = 'error'): NtAppearanceIssue {
  return { code, severity, path, message };
}

export interface NtValidationResult<T> {
  readonly value: T;
  readonly issues: readonly NtAppearanceIssue[];
}

/** Validates a custom theme. Invalid tokens are dropped; an invalid shell returns null. */
export function ntValidateThemeDefinition(input: unknown, path = 'theme'): NtValidationResult<NtThemeDefinition | null> {
  const issues: NtAppearanceIssue[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { value: null, issues: [issue('invalid-theme-definition', path, 'A theme must be an object with id, label, base and tokens.')] };
  }
  const raw = input as Record<string, unknown>;
  if (ntIsBuiltInThemeChoice(raw.id)) {
    return { value: null, issues: [issue('reserved-theme-id', `${path}.id`, `"${String(raw.id)}" is a built-in theme choice.`)] };
  }
  if (!ntIsValidThemeId(raw.id)) {
    return { value: null, issues: [issue('invalid-theme-definition', `${path}.id`, 'Theme ids use lowercase letters, digits and hyphens, start with a letter and have at most 40 characters.')] };
  }
  if (typeof raw.label !== 'string' || !raw.label.trim()) {
    return { value: null, issues: [issue('invalid-theme-definition', `${path}.label`, 'A theme needs a visible label.')] };
  }
  if (raw.base !== 'light' && raw.base !== 'dark') {
    return { value: null, issues: [issue('invalid-theme-definition', `${path}.base`, 'A theme base must be "light" or "dark".')] };
  }
  const tokens: Record<string, string> = {};
  const source = raw.tokens && typeof raw.tokens === 'object' && !Array.isArray(raw.tokens) ? (raw.tokens as Record<string, unknown>) : {};
  for (const [name, value] of Object.entries(source).slice(0, MAX_TOKENS)) {
    const tokenPath = `${path}.tokens.${name}`;
    if (!TOKEN_NAME.test(name) || BRAND_INPUT_TOKEN.test(name)) {
      issues.push(issue('invalid-token-name', tokenPath, BRAND_INPUT_TOKEN.test(name)
        ? 'Brand inputs are set through branding, not themes.'
        : 'Token names must be --nt- custom properties.'));
      continue;
    }
    if (!ntIsSafeTokenValue(value)) {
      issues.push(issue('unsafe-token-value', tokenPath, 'Values must be non-empty, at most 200 characters, and must not contain url(), braces, semicolons, angle brackets or backslashes.'));
      continue;
    }
    if (PRIMITIVE_TOKEN.test(name)) {
      issues.push(issue('invalid-token-name', tokenPath, 'Primitive tokens change every theme; override semantic roles instead.', 'warning'));
    }
    tokens[name] = value.trim();
  }
  if (Object.keys(source).length > MAX_TOKENS) {
    issues.push(issue('invalid-theme-definition', `${path}.tokens`, `Only the first ${MAX_TOKENS} tokens are used.`, 'warning'));
  }
  return {
    value: Object.freeze({ id: raw.id, label: raw.label.trim(), base: raw.base, tokens: Object.freeze(tokens) }),
    issues,
  };
}

function validateColor(value: unknown, path: string, issues: NtAppearanceIssue[]): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string' && ntParseColor(value)) return value.trim();
  issues.push(issue('invalid-color', path, 'Use an opaque #rgb, #rrggbb or rgb() color.'));
  return undefined;
}

function validateFont(value: unknown, path: string, issues: NtAppearanceIssue[]): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string' && FONT_FAMILY.test(value.trim()) && value.trim()) return value.trim();
  issues.push(issue('invalid-font-family', path, 'Use a font-family list of names, quotes and commas.'));
  return undefined;
}

function validateRadius(value: unknown, path: string, issues: NtAppearanceIssue[]): NtRadiusStyle | undefined {
  if (value === undefined) return undefined;
  if (value === 'none' || value === 'small' || value === 'medium' || value === 'large') return value;
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 3) return value;
  issues.push(issue('invalid-radius', path, 'Use none, small, medium, large or a number from 0 to 3.'));
  return undefined;
}

/** Validates branding. Invalid fields are dropped; the rest apply. */
export function ntValidateBranding(input: unknown, path = 'branding'): NtValidationResult<NtBrandingConfig> {
  const issues: NtAppearanceIssue[] = [];
  if (input === undefined || input === null) return { value: {}, issues };
  if (typeof input !== 'object' || Array.isArray(input)) {
    return { value: {}, issues: [issue('invalid-color', path, 'Branding must be an object.')] };
  }
  const raw = input as Record<string, unknown>;
  const entries: [keyof NtBrandingConfig, unknown][] = [
    ['primaryColor', validateColor(raw.primaryColor, `${path}.primaryColor`, issues)],
    ['primaryContrastColor', validateColor(raw.primaryContrastColor, `${path}.primaryContrastColor`, issues)],
    ['accentColor', validateColor(raw.accentColor, `${path}.accentColor`, issues)],
    ['fontFamily', validateFont(raw.fontFamily, `${path}.fontFamily`, issues)],
    ['headingFontFamily', validateFont(raw.headingFontFamily, `${path}.headingFontFamily`, issues)],
    ['borderRadius', validateRadius(raw.borderRadius, `${path}.borderRadius`, issues)],
  ];
  const value = Object.freeze(Object.fromEntries(entries.filter(([, entry]) => entry !== undefined))) as NtBrandingConfig;
  return { value, issues };
}

export interface NtNormalizedAppearanceConfig {
  readonly theme: NtThemeChoice;
  readonly allowThemeSwitching: boolean;
  readonly availableThemes: readonly NtThemeChoice[] | null;
  readonly themes: readonly NtThemeDefinition[];
  readonly accent: NonNullable<NtAppearanceConfig['accent']>;
  readonly density: NonNullable<NtAppearanceConfig['density']>;
  readonly branding: NtBrandingConfig;
  readonly persistence: {
    readonly enabled: boolean;
    readonly storageKey: string;
    readonly storage: NonNullable<NtAppearanceConfig['persistence']>['storage'] | undefined;
  };
}

export const NT_APPEARANCE_RECORD_KEY = 'nt_appearance_selection';

/**
 * Validates an untrusted configuration (it may come from JSON) and fills
 * safe defaults. Never throws. Errors mean a value was replaced by its
 * default; warnings mean it applies but deserves attention.
 */
export function ntValidateAppearanceConfig(input: NtAppearanceConfig | unknown = {}): NtValidationResult<NtNormalizedAppearanceConfig> {
  const issues: NtAppearanceIssue[] = [];
  const raw = (input && typeof input === 'object' && !Array.isArray(input) ? input : {}) as Record<string, unknown>;

  const themes: NtThemeDefinition[] = [];
  const seen = new Set<string>();
  const themeInputs = Array.isArray(raw.themes) ? raw.themes : [];
  themeInputs.forEach((entry, index) => {
    const result = ntValidateThemeDefinition(entry, `themes[${index}]`);
    issues.push(...result.issues);
    if (!result.value) return;
    if (seen.has(result.value.id)) {
      issues.push(issue('duplicate-theme-id', `themes[${index}].id`, `Theme "${result.value.id}" is already defined; the first definition wins.`));
      return;
    }
    seen.add(result.value.id);
    themes.push(result.value);
  });

  const isKnownChoice = (value: unknown): value is NtThemeChoice =>
    ntIsBuiltInThemeChoice(value) || (typeof value === 'string' && seen.has(value));

  let availableThemes: NtThemeChoice[] | null = null;
  if (raw.availableThemes !== undefined) {
    availableThemes = [];
    const list = Array.isArray(raw.availableThemes) ? raw.availableThemes : [];
    list.forEach((choice, index) => {
      if (!isKnownChoice(choice)) {
        issues.push(issue('invalid-theme-choice', `availableThemes[${index}]`, `"${String(choice)}" is not a built-in theme or a registered custom theme.`));
      } else if (!availableThemes!.includes(choice)) {
        availableThemes!.push(choice);
      }
    });
    if (availableThemes.length === 0) {
      issues.push(issue('invalid-theme-choice', 'availableThemes', 'No valid theme choices; using the defaults.'));
      availableThemes = null;
    }
  }

  let theme: NtThemeChoice = 'system';
  if (raw.theme !== undefined) {
    if (!isKnownChoice(raw.theme)) {
      issues.push(issue('invalid-theme-choice', 'theme', `"${String(raw.theme)}" is not a built-in theme or a registered custom theme; using "system".`));
    } else if (availableThemes && !availableThemes.includes(raw.theme)) {
      issues.push(issue('unavailable-theme-choice', 'theme', `"${raw.theme}" is not in availableThemes; using "${availableThemes[0]}".`));
      theme = availableThemes[0]!;
    } else {
      theme = raw.theme;
    }
  } else if (availableThemes && !availableThemes.includes('system')) {
    theme = availableThemes[0]!;
  }

  const accent = raw.accent === undefined ? 'purple' : normalizeAccentPreference(raw.accent);
  if (accent === null) issues.push(issue('invalid-accent', 'accent', 'Use orange, blue, green, purple or neutral; using blue.'));
  const density = raw.density === undefined ? 'comfortable' : normalizeDensityPreference(raw.density);
  if (density === null) issues.push(issue('invalid-density', 'density', 'Use compact, comfortable or spacious; using comfortable.'));

  const branding = ntValidateBranding(raw.branding);
  issues.push(...branding.issues);

  const persistenceRaw = (raw.persistence && typeof raw.persistence === 'object' ? raw.persistence : {}) as Record<string, unknown>;
  let storageKey = NT_APPEARANCE_RECORD_KEY;
  if (persistenceRaw.storageKey !== undefined) {
    if (typeof persistenceRaw.storageKey === 'string' && /^[A-Za-z0-9_.:-]{1,100}$/.test(persistenceRaw.storageKey)) {
      storageKey = persistenceRaw.storageKey;
    } else {
      issues.push(issue('invalid-storage-key', 'persistence.storageKey', `Use letters, digits, _ . : - (max 100); using "${NT_APPEARANCE_RECORD_KEY}".`));
    }
  }
  const storage = persistenceRaw.storage as NtNormalizedAppearanceConfig['persistence']['storage'];

  return {
    value: {
      theme,
      allowThemeSwitching: raw.allowThemeSwitching !== false,
      availableThemes,
      themes,
      accent: accent ?? 'purple',
      density: density ?? 'comfortable',
      branding: branding.value,
      persistence: {
        enabled: persistenceRaw.enabled !== false,
        storageKey,
        storage: storage === undefined ? undefined : storage,
      },
    },
    issues,
  };
}
