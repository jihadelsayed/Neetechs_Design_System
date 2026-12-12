import type { NtDisposable } from '../types/index.js';
import { NT_KEYS } from './keyboard.js';

export type NtAccordionMode = 'single' | 'multiple';

export interface NtAccordionOptions {
  /** Element that contains the `<details class="nt-disclosure">` items. */
  root: HTMLElement;
  /** `single`: opening one closes the others. `multiple`: items are independent. Default `multiple`. */
  mode?: NtAccordionMode;
  /** Selector for the items. Default `details`. */
  itemSelector?: string;
  /** Called when an item opens or closes. */
  onChange?: (item: HTMLDetailsElement, open: boolean) => void;
}

export interface NtAccordionController extends NtDisposable {
  readonly root: HTMLElement;
  readonly items: readonly HTMLDetailsElement[];
  /** Items that are currently open. */
  readonly openItems: readonly HTMLDetailsElement[];
  open(index: number): void;
  close(index: number): void;
  /** Closes every item. */
  closeAll(): void;
}

/**
 * Accordion behavior for a group of native `<details>` disclosures. The
 * native element keeps the toggle semantics and keyboard activation; this
 * adds exclusive (single-open) mode and Arrow Up/Down, Home and End movement
 * between the summaries. Items marked `aria-disabled="true"` are skipped.
 */
export function ntCreateAccordion(options: NtAccordionOptions): NtAccordionController {
  const { root, mode = 'multiple', itemSelector = 'details', onChange } = options;

  function items(): HTMLDetailsElement[] {
    return Array.from(root.querySelectorAll<HTMLDetailsElement>(itemSelector)).filter((item) => item.parentElement === root);
  }

  function summaryOf(item: HTMLDetailsElement): HTMLElement | null {
    return item.querySelector<HTMLElement>(':scope > summary');
  }

  function isDisabled(item: HTMLDetailsElement): boolean {
    return item.getAttribute('aria-disabled') === 'true';
  }

  // The toggle event does not bubble, so it is captured on the root.
  const handleToggle = (event: Event) => {
    const item = event.target;
    if (!(item instanceof HTMLDetailsElement) || item.parentElement !== root) return;
    if (item.open && mode === 'single') {
      for (const other of items()) {
        if (other !== item && other.open) other.open = false;
      }
    }
    onChange?.(item, item.open);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.tagName.toLowerCase() !== 'summary') return;
    const enabled = items().filter((item) => !isDisabled(item));
    const current = enabled.findIndex((item) => summaryOf(item) === target);
    if (current < 0) return;
    let next = -1;
    if (event.key === NT_KEYS.arrowDown) next = (current + 1) % enabled.length;
    else if (event.key === NT_KEYS.arrowUp) next = (current - 1 + enabled.length) % enabled.length;
    else if (event.key === NT_KEYS.home) next = 0;
    else if (event.key === NT_KEYS.end) next = enabled.length - 1;
    if (next < 0) return;
    event.preventDefault();
    summaryOf(enabled[next]!)?.focus({ preventScroll: false });
  };

  const handleClick = (event: MouseEvent) => {
    const summary = event.target instanceof Element ? event.target.closest('summary') : null;
    const item = summary?.parentElement;
    if (item instanceof HTMLDetailsElement && item.parentElement === root && isDisabled(item)) event.preventDefault();
  };

  root.addEventListener('toggle', handleToggle, true);
  root.addEventListener('keydown', handleKeyDown);
  root.addEventListener('click', handleClick);

  // Single mode starts with at most one item open: the first one marked open wins.
  if (mode === 'single') {
    let seen = false;
    for (const item of items()) {
      if (item.open && seen) item.open = false;
      seen ||= item.open;
    }
  }

  return {
    root,
    get items() {
      return items();
    },
    get openItems() {
      return items().filter((item) => item.open);
    },
    open(index) {
      const item = items()[index];
      if (item && !isDisabled(item)) item.open = true;
    },
    close(index) {
      const item = items()[index];
      if (item) item.open = false;
    },
    closeAll() {
      for (const item of items()) item.open = false;
    },
    destroy() {
      root.removeEventListener('toggle', handleToggle, true);
      root.removeEventListener('keydown', handleKeyDown);
      root.removeEventListener('click', handleClick);
    },
  };
}
