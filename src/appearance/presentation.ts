import type { NtBrandingConfig, NtThemeDefinition } from './types.js';
import { ntIsSafeTokenValue } from './validation.js';

/**
 * Pure mapping from branding and custom themes to root attributes and custom
 * properties. The same result is applied in the browser by the appearance
 * manager and serialized on the server, so SSR output and hydration agree.
 */

export const NT_CUSTOM_THEME_ATTRIBUTE = 'data-nt-theme-custom';
export const NT_BRAND_ATTRIBUTE = 'data-nt-brand';
export const NT_RADIUS_ATTRIBUTE = 'data-nt-radius';

export interface NtAppearancePresentationInput {
  readonly customTheme?: NtThemeDefinition | null;
  readonly branding?: NtBrandingConfig;
  /**
   * True under high contrast or forced colors. Custom theme tokens are then
   * withheld, because inline properties would outrank the high-contrast
   * stylesheet. Brand colors are excluded by CSS in that case.
   */
  readonly highContrast?: boolean;
}

export interface NtAppearancePresentation {
  /** Attribute name to value; null means remove. */
  readonly attributes: Readonly<Record<string, string | null>>;
  /** Custom properties to set on the root, in a stable order. */
  readonly properties: Readonly<Record<string, string>>;
}

export function ntAppearancePresentation(input: NtAppearancePresentationInput): NtAppearancePresentation {
  const branding = input.branding ?? {};
  const theme = input.highContrast ? null : input.customTheme ?? null;
  const properties: Record<string, string> = {};

  if (theme) Object.assign(properties, theme.tokens);
  if (branding.primaryColor) properties['--nt-brand-primary'] = branding.primaryColor;
  if (branding.primaryContrastColor) properties['--nt-brand-primary-contrast'] = branding.primaryContrastColor;
  if (branding.accentColor) properties['--nt-brand-accent'] = branding.accentColor;
  if (branding.fontFamily) properties['--nt-font-sans'] = branding.fontFamily;
  if (branding.headingFontFamily) properties['--nt-font-heading'] = branding.headingFontFamily;
  if (typeof branding.borderRadius === 'number') properties['--nt-radius-scale'] = String(branding.borderRadius);

  const branded = Boolean(branding.primaryColor || branding.accentColor);
  return {
    attributes: {
      [NT_CUSTOM_THEME_ATTRIBUTE]: theme ? theme.id : null,
      [NT_BRAND_ATTRIBUTE]: branded ? '' : null,
      [NT_RADIUS_ATTRIBUTE]: typeof branding.borderRadius === 'string' ? branding.borderRadius : null,
    },
    properties,
  };
}

/**
 * Serializes properties for a server-rendered, double-quoted `style`
 * attribute. Values were validated upstream; every entry is checked again
 * and dropped if its name is malformed or its value fails
 * ntIsSafeTokenValue, so the result never contains quotes, angle brackets,
 * ampersands, or semicolons other than the separators.
 */
export function ntSerializeAppearanceStyle(properties: Readonly<Record<string, string>>): string {
  return Object.entries(properties)
    .filter(([name, value]) => /^--nt-[a-z0-9-]+$/.test(name) && ntIsSafeTokenValue(value))
    .map(([name, value]) => `${name}: ${value}`)
    .join('; ');
}

/**
 * Applies a presentation to an element and returns the property names it
 * set, so the next call can remove ones that no longer apply. Uses CSSOM
 * (style.setProperty), which a strict style-src CSP permits.
 */
export function ntApplyAppearancePresentation(
  element: HTMLElement,
  presentation: NtAppearancePresentation,
  previousProperties: readonly string[] = [],
): string[] {
  for (const [name, value] of Object.entries(presentation.attributes)) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
  const next = Object.keys(presentation.properties);
  for (const name of previousProperties) {
    if (!next.includes(name)) element.style.removeProperty(name);
  }
  for (const [name, value] of Object.entries(presentation.properties)) {
    element.style.setProperty(name, value);
  }
  return next;
}
