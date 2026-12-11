/**
 * Shared string-rendering safety helpers for the framework-free renderers
 * (header, appearance controls). Internal: not exported from the package.
 */

/** Escapes text for HTML element content and double- or single-quoted attributes. */
export function ntEscapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}

/** Only HTTP(S) or ordinary relative URLs; no executable schemes or protocol-relative URLs. */
export function ntSafeUrl(value: string | undefined): string | null {
  if (!value || /[\u0000- \u007f\\]/u.test(value) || value.startsWith('//')) return null;
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
    if (!/^https?:\/\//i.test(value)) return null;
    try { new URL(value); } catch { return null; }
  }
  return value;
}
