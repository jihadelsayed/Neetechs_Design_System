import type { NtDisposable } from '../types/index.js';
import { NT_KEYS } from './keyboard.js';
import { ntGetInlineArrowKeys } from './direction.js';

export interface NtTreeOptions {
  /** The `role="tree"` list. */
  root: HTMLElement;
  /** Called when an item is activated (click, Enter or Space). */
  onSelect?: (item: HTMLElement) => void;
  /** Called after a branch expands or collapses. */
  onToggle?: (item: HTMLElement, expanded: boolean) => void;
}

export interface NtTreeController extends NtDisposable {
  readonly root: HTMLElement;
  /** Items that can currently be reached with the arrow keys. */
  visibleItems(): HTMLElement[];
  expand(item: HTMLElement): void;
  collapse(item: HTMLElement): void;
  select(item: HTMLElement): void;
  focusItem(item: HTMLElement): void;
}

/**
 * WAI-ARIA tree view behavior with a roving tabindex. Markup contract:
 * `ul[role=tree] > li[role=treeitem]`, each item holding a `.nt-tree__row`
 * and, for branches, a `ul[role=group]` plus `aria-expanded`. Items with
 * `aria-disabled="true"` stay visible but cannot be focused or selected.
 * Arrow keys follow the reading direction, so RTL mirrors left and right.
 */
export function ntCreateTree(options: NtTreeOptions): NtTreeController {
  const { root, onSelect, onToggle } = options;
  const ITEM = '[role="treeitem"]';

  const isBranch = (item: HTMLElement) => item.hasAttribute('aria-expanded');
  const isDisabled = (item: HTMLElement) => item.getAttribute('aria-disabled') === 'true';
  const groupOf = (item: HTMLElement) => item.querySelector<HTMLElement>(':scope > [role="group"]');
  const parentOf = (item: HTMLElement) => item.parentElement?.closest<HTMLElement>(ITEM) ?? null;
  const rowOf = (item: HTMLElement) => item.querySelector<HTMLElement>(':scope > .nt-tree__row');

  function visibleItems(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(ITEM)).filter((item) => {
      for (let p = parentOf(item); p; p = parentOf(p)) if (p.getAttribute('aria-expanded') !== 'true') return false;
      return true;
    });
  }
  const focusable = () => visibleItems().filter((item) => !isDisabled(item));

  function focusItem(item: HTMLElement): void {
    for (const candidate of root.querySelectorAll<HTMLElement>(ITEM)) candidate.tabIndex = candidate === item ? 0 : -1;
    item.focus();
  }

  function setExpanded(item: HTMLElement, expanded: boolean): void {
    if (!isBranch(item) || isDisabled(item) || item.getAttribute('aria-expanded') === String(expanded)) return;
    item.setAttribute('aria-expanded', String(expanded));
    const group = groupOf(item);
    if (group) group.hidden = !expanded;
    onToggle?.(item, expanded);
  }

  function select(item: HTMLElement): void {
    if (isDisabled(item)) return;
    for (const candidate of root.querySelectorAll<HTMLElement>(`${ITEM}[aria-selected]`)) candidate.setAttribute('aria-selected', 'false');
    item.setAttribute('aria-selected', 'true');
    onSelect?.(item);
  }

  const itemFrom = (target: EventTarget | null): HTMLElement | null =>
    target instanceof Element ? target.closest<HTMLElement>(ITEM) : null;

  const handleKeyDown = (event: KeyboardEvent) => {
    const item = itemFrom(event.target);
    if (!item || !root.contains(item) || event.target !== item) return;
    const items = focusable();
    const index = items.indexOf(item);
    const keys = ntGetInlineArrowKeys(root);
    let handled = true;
    if (event.key === NT_KEYS.arrowDown) items[index + 1] && focusItem(items[index + 1] as HTMLElement);
    else if (event.key === NT_KEYS.arrowUp) items[index - 1] && focusItem(items[index - 1] as HTMLElement);
    else if (event.key === NT_KEYS.home) items[0] && focusItem(items[0] as HTMLElement);
    else if (event.key === NT_KEYS.end) items[items.length - 1] && focusItem(items[items.length - 1] as HTMLElement);
    else if (event.key === keys.next) {
      if (isBranch(item) && item.getAttribute('aria-expanded') !== 'true') setExpanded(item, true);
      else {
        const child = Array.from(groupOf(item)?.querySelectorAll<HTMLElement>(ITEM) ?? []).find((c) => parentOf(c) === item && !isDisabled(c));
        if (child && item.getAttribute('aria-expanded') === 'true') focusItem(child);
      }
    } else if (event.key === keys.previous) {
      if (isBranch(item) && item.getAttribute('aria-expanded') === 'true') setExpanded(item, false);
      else {
        const parent = parentOf(item);
        if (parent && !isDisabled(parent)) focusItem(parent);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      select(item);
      if (event.key === ' ' && isBranch(item)) setExpanded(item, item.getAttribute('aria-expanded') !== 'true');
    } else if (event.key === '*') {
      for (const sibling of Array.from(item.parentElement?.children ?? []) as HTMLElement[]) if (sibling.matches(ITEM)) setExpanded(sibling, true);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const key = event.key.toLowerCase();
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      const match = ordered.find((candidate) => (rowOf(candidate)?.textContent ?? '').trim().toLowerCase().startsWith(key));
      if (match) focusItem(match);
      handled = Boolean(match);
    } else handled = false;
    if (handled) event.preventDefault();
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const row = target.closest<HTMLElement>('.nt-tree__row');
    const item = row ? itemFrom(row) : null;
    if (!item || !root.contains(item) || isDisabled(item)) return;
    focusItem(item);
    if (target.closest('.nt-tree__toggle')) setExpanded(item, item.getAttribute('aria-expanded') !== 'true');
    else {
      select(item);
      if (isBranch(item) && item.dataset.ntTreeToggleOnSelect === 'true') setExpanded(item, item.getAttribute('aria-expanded') !== 'true');
    }
  };

  root.setAttribute('role', 'tree');
  for (const item of root.querySelectorAll<HTMLElement>(ITEM)) {
    item.tabIndex = -1;
    const group = groupOf(item);
    if (group && isBranch(item)) group.hidden = item.getAttribute('aria-expanded') !== 'true';
  }
  const start = root.querySelector<HTMLElement>(`${ITEM}[aria-selected="true"]`) ?? focusable()[0];
  if (start) start.tabIndex = 0;

  root.addEventListener('keydown', handleKeyDown);
  root.addEventListener('click', handleClick);
  return {
    root,
    visibleItems,
    expand: (item) => setExpanded(item, true),
    collapse: (item) => setExpanded(item, false),
    select,
    focusItem,
    destroy() {
      root.removeEventListener('keydown', handleKeyDown);
      root.removeEventListener('click', handleClick);
    },
  };
}
