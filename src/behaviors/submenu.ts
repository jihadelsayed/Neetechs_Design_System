import type { NtDisposable } from '../types/index.js';
import { NT_KEYS } from './keyboard.js';
import { ntCreateRovingFocus } from './keyboard.js';
import { ntGetInlineArrowKeys } from './direction.js';
import { ntCreateOverlay } from './overlay.js';

export interface NtSubmenuOptions {
  /** The parent menu item that opens the submenu (`aria-haspopup="menu"`). */
  item: HTMLElement;
  /** The nested `role="menu"` element. It must live inside the parent menu's content. */
  content: HTMLElement;
  /** Selector for the submenu's items. Default: menu items. */
  itemSelector?: string;
  /** The root menu controller. When given, an outside click closes the whole menu, not just this level. */
  menu?: { close(): void };
  /** Delay before hover opens the submenu, in ms. Default 200. */
  hoverDelay?: number;
  onOpen?: () => void;
  onClose?: () => void;
}

export interface NtSubmenuController extends NtDisposable {
  readonly item: HTMLElement;
  readonly content: HTMLElement;
  readonly isOpen: boolean;
  open(options?: { focus?: 'first' | 'last' | 'none' }): void;
  close(options?: { restoreFocus?: boolean }): void;
}

const ITEM_SELECTOR = '[role="menuitem"], .nt-menu__item';

/**
 * Nested submenu for `ntCreateMenu`. The submenu element is a DOM descendant
 * of the parent menu, so clicks inside it never count as "outside" for the
 * parent. It joins the overlay stack while open, so Escape closes only the
 * submenu and returns focus to its parent item; the parent menu closes it
 * when the parent itself hides.
 *
 * Keys: the inline-end arrow, Enter or Space opens it and focuses the first
 * item; the inline-start arrow closes it. Arrows follow the reading direction.
 * Hover opens it after `hoverDelay` and leaving closes it.
 */
export function ntCreateSubmenu(options: NtSubmenuOptions): NtSubmenuController {
  const { item, content, itemSelector = ITEM_SELECTOR, hoverDelay = 200, menu, onOpen, onClose } = options;
  const doc = content.ownerDocument;
  const win = doc.defaultView;
  const parentMenu = content.parentElement?.closest<HTMLElement>('[role="menu"]') ?? null;
  let isOpen = false;
  let roving: ReturnType<typeof ntCreateRovingFocus> | null = null;
  let hoverTimer = 0;

  // Declared before the overlay: the parent menu counts as inside, so choosing a
  // parent item is not an outside click.
  const overlay = ntCreateOverlay(content, {
    closeOnEscape: true,
    closeOnOutsideClick: true,
    lockScroll: false,
    outsideElements: [parentMenu, item],
    onClose: (reason) => {
      if (reason === 'outside') {
        if (menu) menu.close();
        else close();
      } else close({ restoreFocus: true });
    },
  });

  function sync(): void {
    item.setAttribute('aria-haspopup', 'menu');
    item.setAttribute('aria-expanded', String(isOpen));
    content.setAttribute('role', 'menu');
    content.dataset.state = isOpen ? 'open' : 'closed';
    content.hidden = !isOpen;
    if (!content.id) content.id = `nt-submenu-${Math.random().toString(36).slice(2, 8)}`;
    item.setAttribute('aria-controls', content.id);
  }

  /** Flips to the opposite side when the submenu would leave the viewport. */
  function place(): void {
    delete content.dataset.flip;
    const box = content.getBoundingClientRect();
    const width = win?.innerWidth ?? 0;
    if (box.right > width || box.left < 0) content.dataset.flip = 'true';
  }

  function items(): HTMLElement[] {
    return Array.from(content.querySelectorAll<HTMLElement>(itemSelector)).filter(
      (candidate) => candidate.closest('[role="menu"]') === content,
    );
  }

  function open(openOptions: { focus?: 'first' | 'last' | 'none' } = {}): void {
    if (isOpen || item.getAttribute('aria-disabled') === 'true' || item.hasAttribute('disabled')) return;
    isOpen = true;
    sync();
    overlay.activate();
    place();
    roving ??= ntCreateRovingFocus({ root: content, itemSelector, orientation: 'vertical', loop: true });
    const focus = openOptions.focus ?? 'first';
    if (focus === 'first') roving.focusFirst();
    else if (focus === 'last') roving.focusLast();
    onOpen?.();
  }

  function close(closeOptions: { restoreFocus?: boolean } = {}): void {
    win?.clearTimeout(hoverTimer);
    if (!isOpen) return;
    isOpen = false;
    overlay.deactivate();
    sync();
    if (closeOptions.restoreFocus) item.focus({ preventScroll: true });
    onClose?.();
  }

  const handleItemKeyDown = (event: KeyboardEvent) => {
    const keys = ntGetInlineArrowKeys(item);
    if (event.key === keys.next || event.key === NT_KEYS.enter || event.key === NT_KEYS.space) {
      event.preventDefault();
      event.stopPropagation();
      open({ focus: 'first' });
    }
  };

  const handleItemClick = (event: MouseEvent) => {
    // Opening a submenu is not a selection: keep the parent menu open.
    event.preventDefault();
    event.stopPropagation();
    // Hover may already have opened it: a click keeps it open rather than toggling.
    if (!isOpen) open({ focus: event.detail === 0 ? 'first' : 'none' });
  };

  const handleContentKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.tab) return;
    const keys = ntGetInlineArrowKeys(content);
    if (event.key === keys.previous) {
      event.preventDefault();
      event.stopPropagation();
      close({ restoreFocus: true });
      return;
    }
    // The parent menu's own handlers must not react to keys meant for this level.
    if (event.key !== NT_KEYS.escape) event.stopPropagation();
  };

  const scheduleOpen = () => {
    win?.clearTimeout(hoverTimer);
    hoverTimer = win?.setTimeout(() => open({ focus: 'none' }), hoverDelay) ?? 0;
  };
  const scheduleClose = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    win?.clearTimeout(hoverTimer);
    hoverTimer = win?.setTimeout(() => {
      if (!content.contains(doc.activeElement) || doc.activeElement === item) close();
    }, hoverDelay) ?? 0;
  };
  const handleEnter = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    scheduleOpen();
  };
  const cancelClose = () => win?.clearTimeout(hoverTimer);

  // Close when the parent menu hides (Escape, outside click, selection).
  const observer = parentMenu && win ? new win.MutationObserver(() => { if (parentMenu.hidden) close(); }) : null;
  observer?.observe(parentMenu as HTMLElement, { attributes: true, attributeFilter: ['hidden'] });

  // Moving to another item of the parent menu closes this submenu.
  const handleParentOver = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || event.pointerType === 'touch') return;
    const other = target.closest(itemSelector);
    if (other && other !== item && !content.contains(other) && !item.parentElement?.contains(other)) close();
  };
  parentMenu?.addEventListener('pointerover', handleParentOver);

  const handleContentClick = (event: MouseEvent) => {
    // Selecting a submenu item closes the whole menu through the parent's handler.
    void event;
    close();
  };

  item.addEventListener('keydown', handleItemKeyDown);
  item.addEventListener('click', handleItemClick);
  item.addEventListener('pointerenter', handleEnter);
  item.addEventListener('pointerleave', scheduleClose);
  content.addEventListener('keydown', handleContentKeyDown);
  content.addEventListener('pointerenter', cancelClose);
  content.addEventListener('pointerleave', scheduleClose);
  content.addEventListener('click', handleContentClick);
  sync();

  return {
    item,
    content,
    get isOpen() {
      return isOpen;
    },
    open,
    close,
    destroy() {
      win?.clearTimeout(hoverTimer);
      observer?.disconnect();
      parentMenu?.removeEventListener('pointerover', handleParentOver);
      item.removeEventListener('keydown', handleItemKeyDown);
      item.removeEventListener('click', handleItemClick);
      item.removeEventListener('pointerenter', handleEnter);
      item.removeEventListener('pointerleave', scheduleClose);
      content.removeEventListener('keydown', handleContentKeyDown);
      content.removeEventListener('pointerenter', cancelClose);
      content.removeEventListener('pointerleave', scheduleClose);
      content.removeEventListener('click', handleContentClick);
      overlay.destroy();
    },
  };
}
