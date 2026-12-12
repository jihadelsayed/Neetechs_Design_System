import type {
  NtAlign,
  NtDisposable,
  NtRovingFocusController,
  NtSide,
} from '../types/index.js';
import { ntSetAriaControls } from './ids.js';
import {
  NT_KEYS,
  ntCreateRovingFocus,
  ntIsActivationKey,
} from './keyboard.js';
import {
  ntCreateOverlay,
  type NtCreateOverlayOptions,
  type NtOverlayController,
} from './overlay.js';

export interface NtDropdownOptions {
  trigger: HTMLElement;
  content: HTMLElement;
  itemSelector?: string;
  side?: NtSide;
  align?: NtAlign;
  initialOpen?: boolean;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
  closeOnSelect?: boolean;
  loopFocus?: boolean;
  pattern?: 'menu' | 'listbox';
  typeahead?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  onSelect?: (item: HTMLElement, event: Event) => void;
}

export interface NtDropdownController extends NtDisposable {
  readonly trigger: HTMLElement;
  readonly content: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  toggle(): void;
}

const DEFAULT_ITEM_SELECTOR = [
  '[role="menuitem"]',
  '[role="option"]',
  '.nt-dropdown__item',
  '.nt-menu__item',
].join(',');

export function ntCreateMenuPopover(
  options: NtDropdownOptions,
): NtDropdownController {
  const {
    trigger,
    content,
    itemSelector = DEFAULT_ITEM_SELECTOR,
    side = 'bottom',
    align = 'start',
    initialOpen = false,
    closeOnEscape = true,
    closeOnOutsideClick = true,
    closeOnSelect = true,
    loopFocus = true,
    pattern = 'menu',
    typeahead = true,
    onOpen,
    onClose,
    onSelect,
  } = options;

  let isOpen = false;
  let rovingFocus: NtRovingFocusController | null = null;
  let typeaheadBuffer = '';
  let typeaheadTimer = 0;

  const overlayOptions: NtCreateOverlayOptions = {
    closeOnEscape,
    closeOnOutsideClick,
    lockScroll: false,
    outsideElements: [trigger],
    onClose: () => {
      close();
    },
  };

  const overlay: NtOverlayController = ntCreateOverlay(content, overlayOptions);

  function syncAttributes(): void {
    trigger.setAttribute('aria-haspopup', pattern);
    trigger.setAttribute('aria-expanded', String(isOpen));
    ntSetAriaControls(trigger, content, 'nt-dropdown');

    content.dataset.state = isOpen ? 'open' : 'closed';
    content.dataset.side = side;
    content.dataset.align = align;
    content.setAttribute('role', pattern);

    if (isOpen) {
      content.removeAttribute('hidden');
      return;
    }

    content.setAttribute('hidden', '');
  }

  function ensureRovingFocus(): void {
    if (rovingFocus) {
      return;
    }

    for (const item of content.querySelectorAll<HTMLElement>(itemSelector)) {
      if (!item.hasAttribute('role')) {
        item.setAttribute('role', pattern === 'menu' ? 'menuitem' : 'option');
      }
    }

    rovingFocus = ntCreateRovingFocus({
      root: content,
      itemSelector,
      orientation: 'vertical',
      loop: loopFocus,
    });
  }

  function focusFirstItem(): void {
    ensureRovingFocus();
    rovingFocus?.focusFirst();
  }

  function focusLastItem(): void {
    ensureRovingFocus();
    rovingFocus?.focusLast();
  }

  function open(): void {
    if (isOpen) {
      return;
    }

    isOpen = true;
    syncAttributes();
    overlay.activate();
    ensureRovingFocus();
    onOpen?.();
  }

  function close(): void {
    if (!isOpen) {
      return;
    }

    isOpen = false;
    overlay.deactivate();
    syncAttributes();
    trigger.focus({ preventScroll: true });
    onClose?.();
  }

  function toggle(): void {
    if (isOpen) {
      close();
      return;
    }

    open();
  }

  const handleTriggerClick = () => {
    toggle();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.arrowDown) {
      event.preventDefault();
      open();
      queueMicrotask(focusFirstItem);
      return;
    }

    if (event.key === NT_KEYS.arrowUp) {
      event.preventDefault();
      open();
      queueMicrotask(focusLastItem);
      return;
    }

    // Enter/Space remain native button behavior and are handled by click.
  };

  const handleContentClick = (event: MouseEvent) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    const item = target.closest<HTMLElement>(itemSelector);

    if (!item || !content.contains(item)) {
      return;
    }

    if (
      item.hasAttribute('disabled') ||
      item.getAttribute('aria-disabled') === 'true' ||
      item.dataset.disabled === 'true'
    ) {
      event.preventDefault();
      return;
    }

    onSelect?.(item, event);

    if (closeOnSelect) {
      close();
    }
  };

  const handleContentKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.escape && closeOnEscape) {
      // Escape inside a nested submenu belongs to that submenu's own layer.
      const nested = event.target instanceof Element ? event.target.closest('[role="menu"]') : null;
      if (nested && nested !== content) return;
      event.preventDefault();
      close();
      return;
    }

    if (
      typeahead &&
      event.key.length === 1 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      typeaheadBuffer += event.key.toLocaleLowerCase();
      const ownerWindow = content.ownerDocument.defaultView;
      if (ownerWindow) {
        ownerWindow.clearTimeout(typeaheadTimer);
        typeaheadTimer = ownerWindow.setTimeout(() => {
          typeaheadBuffer = '';
        }, 500);
      }
      const items = Array.from(content.querySelectorAll<HTMLElement>(itemSelector)).filter(
        (item) =>
          (pattern !== 'menu' || item.closest('[role="menu"]') === content) &&
          !item.hasAttribute('disabled') &&
          item.getAttribute('aria-disabled') !== 'true' &&
          item.dataset.disabled !== 'true',
      );
      const match = items.find((item) =>
        (item.textContent ?? '').trim().toLocaleLowerCase().startsWith(typeaheadBuffer),
      );
      if (match) {
        event.preventDefault();
        match.focus({ preventScroll: true });
      }
      return;
    }

    if (!ntIsActivationKey(event)) {
      return;
    }

    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    const item = target.closest<HTMLElement>(itemSelector);

    if (!item || !content.contains(item)) {
      return;
    }

    if (
      item.hasAttribute('disabled') ||
      item.getAttribute('aria-disabled') === 'true' ||
      item.dataset.disabled === 'true'
    ) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    onSelect?.(item, event);

    if (closeOnSelect) {
      close();
    }
  };

  trigger.addEventListener('click', handleTriggerClick);
  trigger.addEventListener('keydown', handleTriggerKeyDown);
  content.addEventListener('click', handleContentClick);
  content.addEventListener('keydown', handleContentKeyDown);

  syncAttributes();

  if (initialOpen) {
    open();
  }

  return {
    trigger,
    content,

    get isOpen() {
      return isOpen;
    },

    open,
    close,
    toggle,

    destroy() {
      trigger.removeEventListener('click', handleTriggerClick);
      trigger.removeEventListener('keydown', handleTriggerKeyDown);
      content.removeEventListener('click', handleContentClick);
      content.removeEventListener('keydown', handleContentKeyDown);
      rovingFocus?.destroy();
      content.ownerDocument.defaultView?.clearTimeout(typeaheadTimer);
      overlay.destroy();
    },
  };
}

/**
 * Compatibility name for the canonical menu/popover controller.
 * The public dropdown pattern remains supported.
 */
export function ntCreateDropdown(
  options: NtDropdownOptions,
): NtDropdownController {
  return ntCreateMenuPopover(options);
}

export type NtMenuOptions = Omit<NtDropdownOptions, 'pattern'>;
export type NtMenuController = NtDropdownController;

/** Creates the canonical application-menu behavior over the shared popover foundation. */
export function ntCreateMenu(options: NtMenuOptions): NtMenuController {
  return ntCreateMenuPopover({ ...options, pattern: 'menu' });
}
