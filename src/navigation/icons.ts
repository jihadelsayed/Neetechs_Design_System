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
  mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 2.9 8.3 7 10 4.1-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.8"/>',
  alert: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M4 20h16"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M4 20h16"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 12h16M12 4v16"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  building: '<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L12 6.3"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  sparkles: '<path d="M11 4c.7 4.4 2.6 6.3 7 7-4.4.7-6.3 2.6-7 7-.7-4.4-2.6-6.3-7-7 4.4-.7 6.3-2.6 7-7z"/><path d="M19 3v4M17 5h4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m4 18 5-5 3 3 4-4 4 4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  note: '<path d="M6 3h9l4 4v14H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 9h5M9 13h6M9 17h4"/>',
  identity: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16a3 3 0 0 1 6 0M14.5 10h3.5M14.5 14h3.5"/>',
  token: '<path d="M12 3l7.5 4.3v8.9L12 20.5l-7.5-4.3V7.3z"/><circle cx="12" cy="11.8" r="2.8"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M4 4l16 16M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.7 3.4M6.3 7.3A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4L20 15M20 20v-5h-5"/>',
  health: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
  transfer: '<path d="M7 4v14M3.5 14.5 7 18l3.5-3.5M17 20V6M13.5 9.5 17 6l3.5 3.5"/>',
  plug: '<path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0zM12 16v5"/>',
  box: '<path d="m4 8 8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  expiry: '<path d="M7 4h10M7 20h10M8 4c0 5 8 6 8 16M16 4c0 5-8 6-8 16"/>',
  tag: '<path d="M4 5a1 1 0 0 1 1-1h7l8 8-8 8-8-8z"/><path d="M8.5 8.5h.01"/>',
  car: '<path d="M4 17v-5l2-5.5h12l2 5.5v5zM4 12h16M6.5 17v2M17.5 17v2M7.5 14.5h.01M16.5 14.5h.01"/>',
  travel: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3M9 8v12M15 8v12"/>',
  gem: '<path d="M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11"/>',
  fingerprint: '<path d="M6 7.5a8 8 0 0 1 13 4.5v2M5 11.5V12a14 14 0 0 1-.8 4.5M8.5 20a16 16 0 0 0 1-6v-2a2.5 2.5 0 0 1 5 0v1a18 18 0 0 1-1.5 7.5M7 15a14 14 0 0 0 .2-3 4.8 4.8 0 0 1 9.6 0v1.5a20 20 0 0 1-.6 4.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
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
