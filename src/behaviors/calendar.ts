import type { NtDisposable } from '../types/index.js';
import { NT_KEYS } from './keyboard.js';
import { ntGetInlineArrowKeys } from './direction.js';

export interface NtCalendarGridOptions {
  root: HTMLElement;
  dateSelector?: string;
  columns?: number;
  liveRegion?: HTMLElement | null;
  /** Move focus into the grid when it is created. Default true. */
  autoFocus?: boolean;
  onSelect?: (date: HTMLElement) => void;
}

export interface NtCalendarGridController extends NtDisposable {
  readonly root: HTMLElement;
  focusDate(index: number): void;
  announceRange(message: string): void;
}

export function ntCreateCalendarGrid(options: NtCalendarGridOptions): NtCalendarGridController {
  const {
    root,
    dateSelector = '[data-nt-calendar-date]',
    columns = 7,
    liveRegion = null,
    autoFocus = true,
    onSelect,
  } = options;
  root.setAttribute('role', 'grid');

  function dates(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(dateSelector)).filter(
      (date) => !date.hasAttribute('disabled') && date.getAttribute('aria-disabled') !== 'true',
    );
  }

  function allDates(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(dateSelector));
  }

  function isEnabled(date: HTMLElement): boolean {
    return !date.hasAttribute('disabled') && date.getAttribute('aria-disabled') !== 'true';
  }

  function focusElement(target: HTMLElement): void {
    allDates().forEach((item) => {
      item.tabIndex = item === target ? 0 : -1;
      if (!item.hasAttribute('role')) item.setAttribute('role', 'gridcell');
    });
    target.focus({ preventScroll: true });
  }

  function focusDate(index: number): void {
    const items = dates();
    const target = items[Math.max(0, Math.min(index, items.length - 1))];
    if (target) focusElement(target);
  }

  /**
   * Moves across the full grid so rows and columns stay aligned when some
   * dates are disabled (for example outside a min/max range), then skips over
   * disabled dates in the same direction. Returns null at the grid edge.
   */
  function stepFrom(all: HTMLElement[], from: number, delta: number): HTMLElement | null {
    for (let index = from + delta; index >= 0 && index < all.length; index += delta) {
      const candidate = all[index];
      if (candidate && isEnabled(candidate)) return candidate;
    }
    return null;
  }

  function edgeOfRow(all: HTMLElement[], from: number, toEnd: boolean): HTMLElement | null {
    const rowStart = from - (from % columns);
    const rowEnd = Math.min(rowStart + columns - 1, all.length - 1);
    for (let index = toEnd ? rowEnd : rowStart; toEnd ? index >= rowStart : index <= rowEnd; index += toEnd ? -1 : 1) {
      const candidate = all[index];
      if (candidate && isEnabled(candidate)) return candidate;
    }
    return null;
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const date = target.closest<HTMLElement>(dateSelector);
    const all = allDates();
    const index = date ? all.indexOf(date) : -1;
    if (index < 0) return;
    const inlineKeys = ntGetInlineArrowKeys(root);
    let next: HTMLElement | null | undefined;
    if (event.key === inlineKeys.next) next = stepFrom(all, index, 1);
    else if (event.key === inlineKeys.previous) next = stepFrom(all, index, -1);
    else if (event.key === NT_KEYS.arrowDown) next = stepFrom(all, index, columns);
    else if (event.key === NT_KEYS.arrowUp) next = stepFrom(all, index, -columns);
    else if (event.key === NT_KEYS.home) next = edgeOfRow(all, index, false);
    else if (event.key === NT_KEYS.end) next = edgeOfRow(all, index, true);
    if (next !== undefined) {
      event.preventDefault();
      if (next) focusElement(next);
    }
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const date = target.closest<HTMLElement>(dateSelector);
    if (!date || !root.contains(date) || date.getAttribute('aria-disabled') === 'true') return;
    for (const item of dates()) item.setAttribute('aria-selected', String(item === date));
    onSelect?.(date);
  };

  root.addEventListener('keydown', handleKeyDown);
  root.addEventListener('click', handleClick);
  const initial = dates().findIndex((date) => date.getAttribute('aria-selected') === 'true');
  if (autoFocus) {
    focusDate(initial >= 0 ? initial : 0);
  } else {
    // Set the roving tab stop without taking focus.
    const items = dates();
    const target = items[initial >= 0 ? initial : 0];
    for (const item of allDates()) {
      item.tabIndex = item === target ? 0 : -1;
      if (!item.hasAttribute('role')) item.setAttribute('role', 'gridcell');
    }
  }

  return {
    root,
    focusDate,
    announceRange(message: string) {
      if (liveRegion) liveRegion.textContent = message.trim();
    },
    destroy() {
      root.removeEventListener('keydown', handleKeyDown);
      root.removeEventListener('click', handleClick);
    },
  };
}
