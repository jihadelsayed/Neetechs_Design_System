import type { NtBrandingConfig, NtThemeDefinition, ResolvedTheme } from './types.js';

/**
 * Optional data for applying the appearance manager's custom theme and
 * branding before first paint. Serialized as JSON into the inline script.
 */
export interface NtInlineAppearanceExtras {
  /** Manager record key (persistence.storageKey). */
  readonly key: string;
  /** Custom themes by id: base theme and token overrides. */
  readonly themes: Readonly<Record<string, { readonly base: ResolvedTheme; readonly tokens: Readonly<Record<string, string>> }>>;
  /** Configured branding (applied first; the stored record overrides it). */
  readonly branding: NtBrandingConfig;
}

/**
 * Pre-paint appearance bootstrap.
 *
 * `ntApplyInlineAppearance` is deliberately self-contained (no imports, no
 * module-level references) so `ntAppearanceBootstrapScript()` can serialize it
 * into a tiny inline `<script>` for the document `<head>`. It runs before the
 * application bundle and before first paint, which removes the light/dark
 * flash on client-rendered pages. It mirrors the resolution order of
 * `createAppearanceController().initialize()` (cookie → local cache → system
 * defaults) and is verified against it by unit tests.
 *
 * It only reads storage; it never writes or deletes anything. Once the
 * application boots, the AppearanceController remains the single owner of
 * appearance state.
 */
export function ntApplyInlineAppearance(
  doc: Document,
  win: Window,
  fallbackResolved: ResolvedTheme = 'dark',
  extras: NtInlineAppearanceExtras | null = null,
): void {
  const state = applyInlineBase(doc, win, fallbackResolved);
  if (state && extras) applyInlineExtras(doc, win, extras, state);
}

/** What the base step resolved; the extras step needs it for precedence. */
interface NtInlineBaseState {
  readonly theme: string;
  readonly highContrast: boolean;
}

/** Self-contained (serialized): shared preference → root attributes. */
function applyInlineBase(doc: Document, win: Window, fallbackResolved: ResolvedTheme): NtInlineBaseState | null {
  const themes = ['system', 'light', 'dark'];
  const accents = ['orange', 'blue', 'green', 'purple', 'neutral'];
  const densities = ['compact', 'comfortable', 'spacious'];
  type Flag = boolean | 'system';
  interface Pref { theme: string; accent: string; density: string; reduceMotion: Flag; highContrast: Flag }
  const defaults: Pref = {
    theme: 'system', accent: 'purple', density: 'comfortable', reduceMotion: 'system', highContrast: 'system',
  };

  const theme = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    const normalized = value.trim().toLowerCase();
    return themes.indexOf(normalized) === -1 ? null : normalized;
  };
  const flag = (value: unknown): Flag | null =>
    value === true || value === false || value === 'system' ? value : null;
  const normalize = (input: Record<string, unknown>): Pref | null => {
    const t = theme(input.theme);
    const a = accents.indexOf(input.accent as string) === -1 ? null : (input.accent as string);
    const d = densities.indexOf(input.density as string) === -1 ? null : (input.density as string);
    const m = input.reduceMotion === undefined ? 'system' : flag(input.reduceMotion);
    const c = input.highContrast === undefined ? 'system' : flag(input.highContrast);
    return t === null || a === null || d === null || m === null || c === null
      ? null
      : { theme: t, accent: a, density: d, reduceMotion: m, highContrast: c };
  };
  const decodeFlag = (value: string | undefined): Flag | null =>
    value === '1' ? true : value === '0' ? false : value === 's' ? 'system' : null;

  const fromCookie = (): Pref | null => {
    let source = '';
    try {
      source = doc.cookie;
    } catch {
      return null;
    }
    const pairs = source ? source.split(';') : [];
    for (let index = 0; index < pairs.length; index += 1) {
      const pair = pairs[index] as string;
      const separator = pair.indexOf('=');
      if (separator === -1 || pair.slice(0, separator).trim() !== 'nt_theme') continue;
      let value = pair.slice(separator + 1).trim();
      try {
        value = decodeURIComponent(value);
      } catch {
        /* Keep the raw value, as the cookie reader does. */
      }
      const legacy = theme(value);
      if (legacy !== null) return { ...defaults, theme: legacy };
      const parts = value.split('|');
      if (parts.length !== 6 || parts[0] !== 'v1') continue;
      const motion = decodeFlag(parts[4]);
      const contrast = decodeFlag(parts[5]);
      if (motion === null || contrast === null) continue;
      const parsed = normalize({
        theme: parts[1], accent: parts[2], density: parts[3], reduceMotion: motion, highContrast: contrast,
      });
      if (parsed) return parsed;
    }
    return null;
  };

  const fromCache = (): Pref | null => {
    try {
      const storage = win.localStorage;
      if (!storage) return null;
      const raw = storage.getItem('nt_appearance_preference');
      if (raw !== null) {
        try {
          const parsed = JSON.parse(raw) as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const normalized = normalize(parsed as Record<string, unknown>);
            if (normalized) return normalized;
          }
        } catch {
          /* Invalid JSON falls through to the legacy theme key. */
        }
      }
      const legacy = theme(storage.getItem('nt_theme_preference'));
      return legacy === null ? null : { ...defaults, theme: legacy };
    } catch {
      return null;
    }
  };

  const matches = (query: string): boolean | null => {
    try {
      return typeof win.matchMedia === 'function' ? win.matchMedia(query).matches : null;
    } catch {
      return null;
    }
  };

  const preference = fromCookie() ?? fromCache() ?? defaults;
  const systemDark = matches('(prefers-color-scheme: dark)');
  const forcedColors = matches('(forced-colors: active)') === true;
  const systemContrast = matches('(prefers-contrast: more)') === true;
  const systemMotion = matches('(prefers-reduced-motion: reduce)') === true;
  const resolvedTheme = preference.theme === 'system'
    ? ((systemDark ?? fallbackResolved === 'dark') ? 'dark' : 'light')
    : preference.theme;
  const highContrast = forcedColors || preference.highContrast === true
    || (preference.highContrast !== false && systemContrast);
  const reducedMotion = preference.reduceMotion === true
    || (preference.reduceMotion !== false && systemMotion);

  const root = doc.documentElement;
  if (!root) return null;
  root.setAttribute('data-nt-theme', resolvedTheme);
  root.setAttribute('data-nt-theme-preference', preference.theme);
  root.setAttribute('data-nt-accent', preference.accent);
  root.setAttribute('data-nt-density', preference.density);
  root.setAttribute('data-nt-contrast', highContrast ? 'high' : 'normal');
  root.setAttribute('data-nt-motion', reducedMotion ? 'reduced' : 'full');
  return { theme: preference.theme, highContrast };
}

/**
 * Self-contained (serialized only when a page configures custom themes or
 * branding): stored custom theme and brand colors → root. Mirrors
 * ntAppearancePresentation and the manager's reconciliation rules.
 */
function applyInlineExtras(doc: Document, win: Window, extras: NtInlineAppearanceExtras, state: NtInlineBaseState): void {
  const root = doc.documentElement;
  if (!root) return;
  const highContrast = state.highContrast;
  let record: { customTheme?: unknown; branding?: unknown } = {};
  try {
    const raw = win.localStorage ? win.localStorage.getItem(extras.key) : null;
    const parsed = raw ? (JSON.parse(raw) as { version?: unknown }) : null;
    if (parsed && typeof parsed === 'object' && parsed.version === 1) record = parsed as typeof record;
  } catch {
    record = {};
  }
  const style = (root as HTMLElement).style;
  if (!style || typeof style.setProperty !== 'function') return;
  const stored = record.branding && typeof record.branding === 'object' ? (record.branding as Record<string, unknown>) : {};
  const brand: Record<string, unknown> = { ...extras.branding, ...stored };
  // Same rules as ntIsSafeTokenValue, kept inline because this function is serialized.
  const allowed = ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix',
    'var', 'calc', 'min', 'max', 'clamp', 'round', 'mod', 'rem', 'abs', 'sign'];
  const text = (value: unknown): string | null => {
    if (typeof value !== 'string' || value.trim() === '' || value.length > 200 || /[;{}<>\\"&@]|javascript:/i.test(value)) {
      return null;
    }
    const calls = value.match(/[a-z-]*\s*\(/gi) || [];
    for (let index = 0; index < calls.length; index += 1) {
      if (allowed.indexOf((calls[index] as string).replace(/[\s(]/g, '').toLowerCase()) === -1) return null;
    }
    return value;
  };
  const id = typeof record.customTheme === 'string' ? record.customTheme : null;
  const custom = id && Object.prototype.hasOwnProperty.call(extras.themes, id) ? extras.themes[id] : null;
  if (custom && !highContrast && custom.base === state.theme) {
    root.setAttribute('data-nt-theme-custom', id as string);
    const tokens = custom.tokens;
    for (const name in tokens) {
      const value = text(tokens[name]);
      if (/^--nt-[a-z0-9-]+$/.test(name) && value !== null) style.setProperty(name, value);
    }
  }
  const props: [string, unknown][] = [
    ['--nt-brand-primary', brand.primaryColor],
    ['--nt-brand-primary-contrast', brand.primaryContrastColor],
    ['--nt-brand-accent', brand.accentColor],
    ['--nt-font-sans', brand.fontFamily],
    ['--nt-font-heading', brand.headingFontFamily],
  ];
  for (let index = 0; index < props.length; index += 1) {
    const entry = props[index] as [string, unknown];
    const value = text(entry[1]);
    if (value !== null) style.setProperty(entry[0], value);
  }
  if (text(brand.primaryColor) !== null || text(brand.accentColor) !== null) root.setAttribute('data-nt-brand', '');
  const radius = brand.borderRadius;
  if (radius === 'none' || radius === 'small' || radius === 'medium' || radius === 'large') root.setAttribute('data-nt-radius', radius);
  else if (typeof radius === 'number' && radius >= 0 && radius <= 3) style.setProperty('--nt-radius-scale', String(radius));
}

export interface NtAppearanceBootstrapScriptOptions {
  /** Theme used when `system` is preferred but the media query is unavailable. Default `dark`. */
  fallbackResolved?: ResolvedTheme;
  /** Custom themes to restore before first paint (the manager config's themes). */
  themes?: readonly NtThemeDefinition[];
  /** Configured branding to apply before first paint. */
  branding?: NtBrandingConfig;
  /** Manager record key. Default nt_appearance_selection. */
  storageKey?: string;
}

/**
 * Returns JavaScript source for an inline `<script>` placed in `<head>` before
 * any stylesheet-dependent content. Wrapped in try/catch so a hostile storage
 * environment can never block rendering. Under a strict CSP, emit it with a
 * nonce or hash.
 */
export function ntAppearanceBootstrapScript(
  options: NtAppearanceBootstrapScriptOptions = {},
): string {
  const fallback = options.fallbackResolved === 'light' ? 'light' : 'dark';
  // Safe compaction: no string literal spans lines, so trimming each line and
  // dropping whole-line comments cannot change behavior.
  const compact = (fn: (...args: never[]) => unknown): string =>
    fn
      .toString()
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '' && !line.startsWith('//') && !/^\/\*.*\*\/$/.test(line))
      .join('\n');
  const extras: NtInlineAppearanceExtras | null =
    options.themes || options.branding
      ? {
          key: options.storageKey ?? 'nt_appearance_selection',
          themes: Object.fromEntries((options.themes ?? []).map((theme) => [theme.id, { base: theme.base, tokens: theme.tokens }])),
          branding: options.branding ?? {},
        }
      : null;
  const base = `(${compact(applyInlineBase)})(document,window,${JSON.stringify(fallback)})`;
  if (!extras) return `try{${base}}catch(e){}`;
  // Escape "<" so no serialized value can close the script element.
  const data = JSON.stringify(extras).replace(/</g, '\\u003c');
  return `try{var s=${base};if(s)(${compact(applyInlineExtras)})(document,window,${data},s)}catch(e){}`;
}
