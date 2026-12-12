import type { NtDisposable } from '../types/index.js';

export interface NtMarkCurrentOptions {
  /** Path to match. Default: the document's current path. */
  path?: string;
  /** Selector for the links to consider. Default `a[href]`. */
  linkSelector?: string;
}

function pathOf(href: string, base: string): string | null {
  try {
    const url = new URL(href, base);
    if (url.origin !== new URL(base).origin) return null;
    return url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  } catch {
    return null;
  }
}

/**
 * Marks the link under `root` that matches the current path with
 * `aria-current="page"` and removes the attribute from every other link.
 * A link matches when its path equals the current one or is a parent of it
 * on a segment boundary; the longest match wins and "/" only matches "/".
 * Returns the marked link, or null.
 */
export function ntMarkCurrent(root: ParentNode, options: NtMarkCurrentOptions = {}): HTMLElement | null {
  const { linkSelector = 'a[href]' } = options;
  const doc = root instanceof Document ? root : (root as Element).ownerDocument;
  const base = doc.baseURI;
  const current = pathOf(options.path ?? doc.defaultView?.location.pathname ?? '/', base) ?? '/';
  let best: HTMLElement | null = null;
  let bestLength = -1;
  for (const link of root.querySelectorAll<HTMLElement>(linkSelector)) {
    link.removeAttribute('aria-current');
    const target = pathOf(link.getAttribute('href') ?? '', base);
    if (target === null) continue;
    const matches = target === current || (target !== '/' && current.startsWith(`${target}/`));
    if (matches && target.length > bestLength) {
      best = link;
      bestLength = target.length;
    }
  }
  best?.setAttribute('aria-current', 'page');
  return best;
}

export interface NtBreadcrumbOptions {
  /** The `.nt-breadcrumb` element. */
  root: HTMLElement;
  /** Collapse the middle items behind an ellipsis button when there are more than this many. Default 4. */
  maxItems?: number;
  /** Accessible name of the ellipsis button. Default "Show hidden pages". */
  expandLabel?: string;
  /** Mark the current page from the URL. Default true. */
  markCurrent?: boolean;
}

export interface NtBreadcrumbController extends NtDisposable {
  readonly root: HTMLElement;
  /** True while the middle items are collapsed. */
  readonly collapsed: boolean;
  expand(): void;
}

/**
 * Breadcrumb behavior: marks the current page and, for long trails, keeps
 * the first and last two items visible and collapses the rest behind an
 * ellipsis button. The hidden items stay in the DOM (hidden) until expanded.
 */
export function ntCreateBreadcrumb(options: NtBreadcrumbOptions): NtBreadcrumbController {
  const { root, maxItems = 4, expandLabel = 'Show hidden pages', markCurrent = true } = options;
  if (markCurrent) ntMarkCurrent(root);
  const list = root.querySelector<HTMLElement>('.nt-breadcrumb__list');
  const items = list ? Array.from(list.querySelectorAll<HTMLElement>(':scope > .nt-breadcrumb__item')) : [];
  let collapsed = false;
  let placeholder: HTMLLIElement | null = null;

  function expand(): void {
    if (!collapsed) return;
    for (const item of items) item.hidden = false;
    placeholder?.remove();
    placeholder = null;
    collapsed = false;
  }

  if (list && items.length > maxItems) {
    const hidden = items.slice(1, items.length - 2);
    for (const item of hidden) item.hidden = true;
    const doc = root.ownerDocument;
    placeholder = doc.createElement('li');
    placeholder.className = 'nt-breadcrumb__item';
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'nt-breadcrumb__ellipsis';
    button.setAttribute('aria-label', expandLabel);
    button.textContent = '…';
    const separator = doc.createElement('span');
    separator.className = 'nt-breadcrumb__separator';
    separator.setAttribute('aria-hidden', 'true');
    separator.textContent = '/';
    placeholder.append(button, separator);
    items[0]?.after(placeholder);
    collapsed = true;
    button.addEventListener('click', () => {
      expand();
      (items[1] ?? items[0])?.querySelector<HTMLElement>('a, button')?.focus();
    });
  }

  return {
    root,
    get collapsed() {
      return collapsed;
    },
    expand,
    destroy() {
      expand();
    },
  };
}
