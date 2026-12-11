/**
 * WCAG 2.x contrast helpers for validating custom brand colors before they
 * ship. Pure functions: no DOM, safe on the server and in build scripts.
 */

export interface NtRgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** Canvas colors the brand primary must stand out against (theme --nt-bg-app). */
export const NT_BRAND_CONTRAST_CANVASES = Object.freeze({
  light: '#f8fafc',
  dark: '#0b0e14',
});

/** WCAG 2.2 thresholds: 1.4.3 text (AA), 1.4.11 non-text UI components. */
export const NT_CONTRAST_TEXT_AA = 4.5;
export const NT_CONTRAST_NON_TEXT = 3;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB = /^rgba?\(\s*(\d{1,3})\s*[ ,]\s*(\d{1,3})\s*[ ,]\s*(\d{1,3})\s*(?:[,/]\s*(?:1|1\.0+|100%)\s*)?\)$/i;

/** Parses #rgb, #rrggbb and opaque rgb()/rgba(). Returns null otherwise. */
export function ntParseColor(value: string): NtRgb | null {
  const text = value.trim();
  const hex = HEX.exec(text);
  if (hex) {
    const digits = hex[1]!;
    const full = digits.length === 3 ? digits.split('').map((d) => d + d).join('') : digits;
    return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) };
  }
  const rgb = RGB.exec(text);
  if (rgb) {
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number) as [number, number, number];
    if ([r, g, b].every((channel) => channel <= 255)) return { r, g, b };
  }
  return null;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function ntRelativeLuminance(color: NtRgb): number {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** WCAG contrast ratio between two colors, 1 to 21. Null if either is unparseable. */
export function ntContrastRatio(foreground: string, background: string): number | null {
  const a = ntParseColor(foreground);
  const b = ntParseColor(background);
  if (!a || !b) return null;
  const [light, dark] = [ntRelativeLuminance(a), ntRelativeLuminance(b)].sort((x, y) => y - x) as [number, number];
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

export interface NtBrandContrastOptions {
  /** Value intended for --nt-brand-primary. */
  readonly primary: string;
  /** Value intended for --nt-brand-primary-contrast. Default white. */
  readonly primaryContrast?: string;
  /** Themes the brand must work in. Default both. */
  readonly themes?: readonly ('light' | 'dark')[];
}

export interface NtBrandContrastIssue {
  readonly check: 'text-on-primary' | 'primary-on-canvas' | 'invalid-color';
  readonly theme?: 'light' | 'dark';
  readonly ratio?: number;
  readonly required?: number;
  readonly message: string;
}

export interface NtBrandContrastReport {
  readonly ok: boolean;
  /** Contrast of --nt-brand-primary-contrast text on the primary color. */
  readonly textOnPrimary: number | null;
  /** Contrast of the primary color against each theme canvas (focus rings, borders). */
  readonly primaryOnCanvas: Readonly<Partial<Record<'light' | 'dark', number | null>>>;
  readonly issues: readonly NtBrandContrastIssue[];
}

/**
 * Development-time check for custom brand colors. Buttons need readable text
 * on the primary (4.5:1); focus rings and selected borders drawn in the
 * primary need 3:1 against the page canvas. The report never throws.
 */
export function ntCheckBrandContrast(options: NtBrandContrastOptions): NtBrandContrastReport {
  const contrast = options.primaryContrast ?? '#ffffff';
  const themes = options.themes ?? ['light', 'dark'];
  const issues: NtBrandContrastIssue[] = [];
  for (const [name, value] of [['primary', options.primary], ['primaryContrast', contrast]] as const) {
    if (!ntParseColor(value)) issues.push({ check: 'invalid-color', message: `${name} must be an opaque #rgb, #rrggbb or rgb() color: ${value}` });
  }
  if (issues.length) return { ok: false, textOnPrimary: null, primaryOnCanvas: {}, issues };

  const textOnPrimary = ntContrastRatio(contrast, options.primary);
  if (textOnPrimary !== null && textOnPrimary < NT_CONTRAST_TEXT_AA) {
    issues.push({ check: 'text-on-primary', ratio: textOnPrimary, required: NT_CONTRAST_TEXT_AA, message: `Text on the primary color is ${textOnPrimary}:1; buttons need ${NT_CONTRAST_TEXT_AA}:1.` });
  }
  const primaryOnCanvas: Partial<Record<'light' | 'dark', number | null>> = {};
  for (const theme of themes) {
    const ratio = ntContrastRatio(options.primary, NT_BRAND_CONTRAST_CANVASES[theme]);
    primaryOnCanvas[theme] = ratio;
    if (ratio !== null && ratio < NT_CONTRAST_NON_TEXT) {
      issues.push({ check: 'primary-on-canvas', theme, ratio, required: NT_CONTRAST_NON_TEXT, message: `The primary color is ${ratio}:1 against the ${theme} canvas; focus rings need ${NT_CONTRAST_NON_TEXT}:1.` });
    }
  }
  return { ok: issues.length === 0, textOnPrimary, primaryOnCanvas, issues };
}
