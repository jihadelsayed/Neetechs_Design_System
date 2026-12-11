import { NT_KEYS } from '../behaviors/keyboard.js';
import { ntCreateNavbar, type NtNavbarController } from '../behaviors/navigation.js';
import type { NtNavigationEngine } from './engine.js';
import { ntCreateNavKeyboard, type NtNavKeyboardController } from './keyboard.js';
import {
  ntRenderNavBar,
  ntRenderNavBreadcrumb,
  ntRenderNavMenu,
  ntRenderNavTree,
  type NtNavBreadcrumbOptions,
  type NtNavRenderOptions,
  type NtNavDensity,
} from './render.js';
import type { NtNavRegionView, NtNavView } from './types.js';

export type NtNavPresentation = 'tree' | 'icons' | 'horizontal' | 'bar' | 'breadcrumb';

export interface NtMountNavigationOptions extends NtNavRenderOptions {
  /** Default 'tree'. */
  readonly presentation?: NtNavPresentation;
  readonly density?: NtNavDensity;
  /** Breadcrumb only: entries before the trail. */
  readonly leading?: NtNavBreadcrumbOptions['leading'];
}

export interface NtNavigationMount {
  /** Re-renders now (normally automatic on region changes). */
  refresh(): void;
  destroy(): void;
}

function escapeSelector(value: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(value) : value.replace(/["\\]/g, '\\$&');
}

/** A primary click without modifiers: the only click the application router may take over. */
function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.defaultPrevented;
}

/**
 * Renders one region into `host` and keeps it current. Clicks go through
 * the engine: actions run their registered callback, route entries go to the
 * engine's router (plain clicks only; modified clicks keep browser
 * behaviour), groups expand and collapse. Re-renders happen only when the
 * region's view changes, and keep keyboard focus on the same entry.
 */
export function ntMountNavigation(
  host: HTMLElement,
  engine: NtNavigationEngine,
  region: string,
  options: NtMountNavigationOptions,
): NtNavigationMount {
  const presentation = options.presentation ?? 'tree';
  const renderOptions = { ...options, icons: options.icons ?? engine.icons };
  let navbar: NtNavbarController | null = null;
  let keyboard: NtNavKeyboardController | null = null;

  const html = (view: NtNavRegionView): string => {
    switch (presentation) {
      case 'bar':
        return ntRenderNavBar(view, renderOptions);
      case 'breadcrumb':
        return ntRenderNavBreadcrumb(view.trail, { label: options.label, ...(options.leading ? { leading: options.leading } : {}) });
      case 'icons':
      case 'horizontal':
        return ntRenderNavTree(view, { ...renderOptions, variant: presentation, ...(options.density ? { density: options.density } : {}) });
      default:
        return ntRenderNavTree(view, { ...renderOptions, ...(options.density ? { density: options.density } : {}) });
    }
  };

  const render = (view: NtNavRegionView): void => {
    const doc = host.ownerDocument;
    const active = doc.activeElement instanceof HTMLElement && host.contains(doc.activeElement) ? doc.activeElement : null;
    const focusId = active?.closest<HTMLElement>('[data-nt-nav-id]')?.dataset.ntNavId ?? null;
    navbar?.destroy();
    keyboard?.destroy();
    navbar = null;
    keyboard = null;
    host.innerHTML = html(view);
    const root = host.firstElementChild instanceof HTMLElement ? host.firstElementChild : null;
    if (root && presentation === 'bar') navbar = ntCreateNavbar({ root });
    if (root && (presentation === 'tree' || presentation === 'icons')) {
      keyboard = ntCreateNavKeyboard({ root, onExpand: (id, expanded) => engine.setExpanded(region, id, expanded) });
    }
    if (focusId) host.querySelector<HTMLElement>(`[data-nt-nav-id="${escapeSelector(focusId)}"]`)?.focus();
  };

  const handleClick = (event: MouseEvent): void => {
    const element = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-nt-nav-id]') : null;
    if (!element || !host.contains(element)) return;
    const id = element.dataset.ntNavId as string;
    if (element.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    // Bar triggers are owned by the navbar disclosure controller.
    if (element.classList.contains('nt-navbar__trigger')) return;
    const view = engine.find(region, id);
    if (!view) return;
    if (view.kind === 'link') return;
    if (view.kind === 'route' && (!isPlainClick(event))) return;
    const result = engine.activate(region, id, event);
    if (result === 'navigated' || result === 'action' || result === 'toggled') event.preventDefault();
  };

  render(engine.region(region));
  host.addEventListener('click', handleClick);
  const unsubscribe = engine.subscribe(region, render);

  return {
    refresh: () => render(engine.region(region)),
    destroy() {
      unsubscribe();
      host.removeEventListener('click', handleClick);
      navbar?.destroy();
      keyboard?.destroy();
    },
  };
}

/* ------------------------------------------------------------------------ *
 * Context menu
 * ------------------------------------------------------------------------ */

export interface NtNavContextMenuOptions extends NtNavRenderOptions {
  /** Entries to show; default the region's items. */
  readonly items?: () => readonly NtNavView[];
}

export interface NtNavContextMenu {
  readonly isOpen: boolean;
  /** Opens at viewport coordinates (defaults to the target's corner). */
  open(x?: number, y?: number): void;
  close(options?: { restoreFocus?: boolean }): void;
  destroy(): void;
}

const MENU_ITEM = '[role="menuitem"]:not([aria-disabled="true"])';

/**
 * A context menu for `target` built from navigation entries: opens on
 * right click, Shift+F10 and the ContextMenu key. Arrow keys, Home and End
 * move between items, Enter and Space activate, Escape and Tab close, and
 * focus returns to the target. Selection runs through the engine like any
 * other navigation activation.
 */
export function ntMountNavContextMenu(
  target: HTMLElement,
  engine: NtNavigationEngine,
  region: string,
  options: NtNavContextMenuOptions,
): NtNavContextMenu {
  const doc = target.ownerDocument;
  const container = doc.createElement('div');
  container.className = 'nt-nav-context';
  container.hidden = true;
  doc.body.appendChild(container);
  let isOpen = false;

  const items = (): HTMLElement[] => Array.from(container.querySelectorAll<HTMLElement>(MENU_ITEM));

  const close = (closeOptions: { restoreFocus?: boolean } = {}): void => {
    if (!isOpen) return;
    isOpen = false;
    container.hidden = true;
    container.innerHTML = '';
    target.removeAttribute('aria-expanded');
    doc.removeEventListener('pointerdown', handleOutside, true);
    if (closeOptions.restoreFocus !== false) target.focus({ preventScroll: true });
  };

  const open = (x?: number, y?: number): void => {
    const entries = options.items ? options.items() : engine.region(region).items;
    container.innerHTML = ntRenderNavMenu(entries, { ...options, icons: options.icons ?? engine.icons });
    const rect = target.getBoundingClientRect();
    container.style.setProperty('left', `${x ?? rect.left}px`);
    container.style.setProperty('top', `${y ?? rect.bottom}px`);
    container.hidden = false;
    isOpen = true;
    target.setAttribute('aria-expanded', 'true');
    doc.addEventListener('pointerdown', handleOutside, true);
    // Keep the menu inside the viewport.
    const view = doc.defaultView;
    if (view) {
      const box = container.getBoundingClientRect();
      if (box.right > view.innerWidth) container.style.setProperty('left', `${Math.max(0, view.innerWidth - box.width)}px`);
      if (box.bottom > view.innerHeight) container.style.setProperty('top', `${Math.max(0, view.innerHeight - box.height)}px`);
    }
    items()[0]?.focus();
  };

  function handleOutside(event: PointerEvent): void {
    if (event.target instanceof Node && container.contains(event.target)) return;
    close({ restoreFocus: false });
  }

  const handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    open(event.clientX, event.clientY);
  };

  const handleTargetKey = (event: KeyboardEvent): void => {
    if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
      event.preventDefault();
      open();
    }
  };

  const handleMenuKey = (event: KeyboardEvent): void => {
    const list = items();
    const index = list.indexOf(doc.activeElement as HTMLElement);
    let next: HTMLElement | undefined;
    switch (event.key) {
      case NT_KEYS.arrowDown:
        next = list[(index + 1) % list.length];
        break;
      case NT_KEYS.arrowUp:
        next = list[(index - 1 + list.length) % list.length];
        break;
      case NT_KEYS.home:
        next = list[0];
        break;
      case NT_KEYS.end:
        next = list[list.length - 1];
        break;
      case NT_KEYS.escape:
        event.preventDefault();
        close();
        return;
      case NT_KEYS.tab:
        close({ restoreFocus: false });
        return;
      case NT_KEYS.space:
        if (doc.activeElement instanceof HTMLElement && container.contains(doc.activeElement)) {
          event.preventDefault();
          doc.activeElement.click();
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    next?.focus();
  };

  const handleMenuClick = (event: MouseEvent): void => {
    const element = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-nt-nav-id]') : null;
    if (!element) return;
    if (element.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    const view = engine.find(region, element.dataset.ntNavId as string);
    if (view && view.kind !== 'link' && !(view.kind === 'route' && !isPlainClick(event))) {
      const result = engine.activate(region, view.id, event);
      if (result === 'navigated' || result === 'action') event.preventDefault();
    }
    close();
  };

  target.addEventListener('contextmenu', handleContextMenu);
  target.addEventListener('keydown', handleTargetKey);
  container.addEventListener('keydown', handleMenuKey);
  container.addEventListener('click', handleMenuClick);
  if (!target.hasAttribute('aria-haspopup')) target.setAttribute('aria-haspopup', 'menu');

  return {
    get isOpen() {
      return isOpen;
    },
    open,
    close,
    destroy() {
      close({ restoreFocus: false });
      target.removeEventListener('contextmenu', handleContextMenu);
      target.removeEventListener('keydown', handleTargetKey);
      container.removeEventListener('keydown', handleMenuKey);
      container.removeEventListener('click', handleMenuClick);
      container.remove();
    },
  };
}
