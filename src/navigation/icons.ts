import { NT_NAV_ICON_PATTERN } from './validation.js';

/**
 * Navigation icon set. Built-in icons are 24×24 stroke outlines that use
 * currentColor. Applications register more with `registerIcon`, from code:
 * the markup is parsed against an allowlist of SVG shape elements and
 * attributes and rebuilt, so registered icons cannot carry script, event
 * handlers, links, styles or external resources.
 */
const BUILT_IN: Readonly<Record<string, string>> = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  dashboard: '<rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/>',
  folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  account: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="7"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5m4 5V8m4 8v-3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  billing: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 7-2 8-2 8h16s-2-1-2-8M10 20h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/>',
  tools: '<path d="m14 7 3 3 4-4a6 6 0 0 1-8 8l-7 7-3-3 7-7a6 6 0 0 1 8-8z"/>',
  workspace: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 13h18"/>',
  apps: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  logout: '<path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  rss: '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
};

const ELEMENTS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'g']);
const ATTRIBUTES = new Set([
  'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', 'clip-rule', 'opacity', 'transform',
]);
const ATTRIBUTE_VALUE = /^[\w\s.,#%()+-]{0,4000}$/;
const TOKEN = /<\s*(\/?)\s*([a-zA-Z]+)((?:\s+[a-zA-Z-]+\s*=\s*"[^"<>]*")*)\s*(\/?)\s*>|([^<]+)/g;
const ATTRIBUTE = /([a-zA-Z-]+)\s*=\s*"([^"<>]*)"/g;

/**
 * Parses SVG shape markup (the content of a 24×24 viewBox) against the
 * allowlist and returns rebuilt markup, or null when anything is outside it.
 */
export function ntSanitizeNavIcon(markup: string): string | null {
  if (typeof markup !== 'string' || markup.length > 8000) return null;
  let output = '';
  const open: string[] = [];
  let consumed = 0;
  for (const match of markup.matchAll(TOKEN)) {
    // Every character must belong to a recognized token; a stray "<" fails.
    if (match.index !== consumed) return null;
    consumed += match[0].length;
    const [, closing, rawName, rawAttributes = '', selfClosing, text] = match;
    if (text !== undefined) {
      if (text.trim() !== '') return null;
      continue;
    }
    const name = (rawName as string).toLowerCase();
    if (!ELEMENTS.has(name)) return null;
    if (closing) {
      if (open.pop() !== name) return null;
      output += `</${name}>`;
      continue;
    }
    let attributes = '';
    for (const [, attributeName, value] of rawAttributes.matchAll(ATTRIBUTE)) {
      const key = (attributeName as string).toLowerCase();
      if (!ATTRIBUTES.has(key) || !ATTRIBUTE_VALUE.test(value as string) || /url\s*\(/i.test(value as string)) return null;
      attributes += ` ${key}="${value}"`;
    }
    if (selfClosing) output += `<${name}${attributes}/>`;
    else {
      open.push(name);
      output += `<${name}${attributes}>`;
    }
  }
  if (open.length > 0 || consumed !== markup.length) return null;
  return output === '' ? null : output;
}

export interface NtNavIconRegistry {
  /** Registers or replaces an icon. Throws on an invalid name or markup outside the allowlist. */
  registerIcon(name: string, markup: string): void;
  hasIcon(name: string): boolean;
  /** Full decorative SVG element, or '' for an unknown name. */
  renderIcon(name: string | null, className?: string): string;
}

export function ntCreateNavIconRegistry(icons: Readonly<Record<string, string>> = {}): NtNavIconRegistry {
  const registered = new Map<string, string>(Object.entries(BUILT_IN));
  const registerIcon = (name: string, markup: string): void => {
    if (!NT_NAV_ICON_PATTERN.test(name)) throw new TypeError(`Invalid icon name "${name}".`);
    const safe = ntSanitizeNavIcon(markup);
    if (safe === null) throw new TypeError(`Icon "${name}" contains markup outside the SVG shape allowlist.`);
    registered.set(name, safe);
  };
  for (const [name, markup] of Object.entries(icons)) registerIcon(name, markup);
  return {
    registerIcon,
    hasIcon: (name) => registered.has(name),
    renderIcon(name, className = 'nt-nav__icon') {
      const body = name ? registered.get(name) : undefined;
      if (!body) return '';
      const safeClass = /^[\w -]{1,80}$/.test(className) ? className : 'nt-nav__icon';
      return `<svg class="${safeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
    },
  };
}

export const NT_NAV_BUILT_IN_ICONS: readonly string[] = Object.keys(BUILT_IN);
