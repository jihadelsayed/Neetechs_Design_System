/**
 * Destination validation for navigation entries. Routes are in-application
 * paths; hrefs are ordinary links. Neither may carry an executable scheme.
 */

const CONTROL_OR_SPACE = /[\u0000- \u007f\\]/u;
const SCHEME = /^([a-z][a-z\d+.-]*):/i;
const LINK_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

/** An application route: starts with one "/", no scheme, no whitespace or backslash. */
export function ntIsValidNavRoute(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 2048 &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !CONTROL_OR_SPACE.test(value)
  );
}

export interface NtNavHrefCheck {
  readonly href: string;
  /** Absolute http(s) URL (or protocol-relative URL) pointing at another site. */
  readonly external: boolean;
}

/**
 * Accepts http(s), mailto and tel URLs and relative references. Rejects
 * javascript:, data:, vbscript: and every other scheme, control characters,
 * whitespace and backslashes. Returns null when the value is unsafe.
 */
export function ntCheckNavHref(value: unknown): NtNavHrefCheck | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048 || CONTROL_OR_SPACE.test(value)) {
    return null;
  }
  if (value.startsWith('//')) {
    return isParseable(`https:${value}`) ? { href: value, external: true } : null;
  }
  const scheme = SCHEME.exec(value)?.[1]?.toLowerCase();
  if (scheme === undefined) return { href: value, external: false };
  if (!LINK_SCHEMES.has(scheme)) return null;
  if ((scheme === 'http' || scheme === 'https') && !isParseable(value)) return null;
  return { href: value, external: scheme === 'http' || scheme === 'https' };
}

function isParseable(value: string): boolean {
  try {
    return new URL(value).host !== '';
  } catch {
    return false;
  }
}

/** Path part of a URL or route: no query or fragment, no trailing slash (except "/"). */
export function ntNormalizeNavPath(value: string): string {
  let path = value;
  const cut = path.search(/[?#]/);
  if (cut !== -1) path = path.slice(0, cut);
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(path)) {
    try {
      path = new URL(path).pathname;
    } catch {
      return '/';
    }
  }
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path || '/';
}
