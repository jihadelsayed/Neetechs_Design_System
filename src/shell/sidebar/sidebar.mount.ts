import { ntCreateSidebar, type NtSidebarController as NtSidebarBehavior } from '../../behaviors/sidebar.js';
import { NT_VIEWPORTS, ntViewportQuery } from '../../behaviors/viewport.js';
import { ntCreateNavKeyboard, type NtNavKeyboardController } from '../../navigation/keyboard.js';
import type { NtNavigationEngine } from '../../navigation/engine.js';
import type { NtNavView } from '../../navigation/types.js';
import { NT_SIDEBAR_REGIONS, ntCreateSidebarConfig } from './sidebar.configure.js';
import { ntRenderSidebar } from './sidebar.render.js';
import { ntCreateSidebarState, type NtSidebarState } from './sidebar.state.js';
import type { NtSidebarConfig, NtConfigurableSidebarOptions, NtSidebarRegion, NtSidebarRegionNames, NtSidebarStateOptions, NtSidebarStateSnapshot } from './sidebar.types.js';

export interface NtSidebarMountOptions {
  /** Engine region names (give each sidebar instance its own). Default NT_SIDEBAR_REGIONS. */
  readonly regions?: NtSidebarRegionNames;
  /** External button that opens the drawer, e.g. the header's menu button. */
  readonly menuToggle?: HTMLElement | null;
  /** Preference storage; see ntCreateSidebarState. Omit for memory only. */
  readonly storage?: NtSidebarStateOptions['storage'];
  /** Slot regions with framework-rendered content (kept across re-renders). */
  readonly outlets?: Partial<Record<NtSidebarRegion, 'append' | 'replace'>>;
  /** Host actions such as search. The sidebar reports them; it never performs them. */
  readonly onAction?: (action: string) => void;
  /** Collapse, drawer and peek changes, e.g. to sync an application shell. */
  readonly onStateChange?: (state: NtSidebarStateSnapshot) => void;
  /** Internal brand link: return true when the application router handled it. */
  readonly onNavigate?: (href: string) => boolean;
  /** Called after every render, e.g. to project framework slot content. */
  readonly onRender?: (frame: HTMLElement) => void;
}

export interface NtSidebarMount {
  readonly frame: HTMLElement;
  readonly state: NtSidebarState;
  readonly config: NtSidebarConfig | null;
  setCollapsed(collapsed: boolean): void;
  toggleCollapsed(): void;
  open(): void;
  close(): void;
  toggle(): void;
  /** Replace the sidebar options at runtime (variant, regions, labels, widths...). */
  update(options: NtConfigurableSidebarOptions): void;
  destroy(): void;
}

const mounted = new WeakSet<HTMLElement>();
const ENTRY = '.nt-sidebar__item, .nt-sidebar__group-trigger';
const DEFAULT_MIN_WIDTH = 200;
const DEFAULT_MAX_WIDTH = 400;

/**
 * Renders a configurable sidebar into host and attaches behavior: menus and
 * group state from the navigation engine, collapse and drawer state from the
 * sidebar state, interactions from the existing ntCreateSidebar controller
 * (rail titles, drawer focus trap, Escape, outside click, scroll lock, focus
 * return) and RTL-aware arrow keys. Re-renders keep the frame element, focus
 * and framework slot content.
 */
export function ntMountSidebar(host: HTMLElement, engine: NtNavigationEngine, options: NtConfigurableSidebarOptions = {}, mount: NtSidebarMountOptions = {}): NtSidebarMount {
  if (!host.isConnected) throw new Error('ntMountSidebar: host must be connected.');
  if (mounted.has(host)) throw new Error('ntMountSidebar: host already mounted.');
  mounted.add(host);
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const names = mount.regions ?? NT_SIDEBAR_REGIONS;
  const areaRegion = { main: names.main, top: names.top, bottom: names.bottom } as Record<string, string>;
  let current = options;
  let config: NtSidebarConfig | null = null;
  const id = current.id ?? 'nt-sidebar';
  const state = ntCreateSidebarState({
    storage: current.rememberState === false ? null : mount.storage ?? null,
    storageKey: `nt-sidebar:${id}:collapsed`,
    ...(current.defaultCollapsed === undefined ? {} : { defaultCollapsed: current.defaultCollapsed }),
  });
  let behavior: NtSidebarBehavior | null = null;
  let keyboard: NtNavKeyboardController | null = null;
  let autoQuery: MediaQueryList | null = null;
  let frame: HTMLElement | null = null;
  let destroyed = false;
  // A re-render closes and reopens the drawer controller; that is not a user-visible change.
  let rendering = false;
  // The open rail submenu, kept across re-renders by group id.
  let flyout: string | null = null;
  let filterText = '';
  let resizedWidth: number | null = null;
  const widthKey = `nt-sidebar:${id}:width`;
  const widthStorage = current.rememberState === false ? null : mount.storage ?? null;
  const widthBounds = (): readonly [number, number] => {
    const min = Math.max(120, current.minWidth ?? DEFAULT_MIN_WIDTH);
    return [min, Math.max(min, current.maxWidth ?? DEFAULT_MAX_WIDTH)];
  };
  try {
    const stored = Number(widthStorage?.getItem(widthKey));
    if (stored > 0) resizedWidth = stored;
  } catch {
    // Unavailable storage: use the configured width.
  }

  // Off-canvas the sidebar always opens in full, so the rail markup is not used there.
  let drawerQuery: MediaQueryList | null = null;
  const railApplied = (): boolean => state.get().rail && !drawerQuery?.matches;

  const resolve = (): NtSidebarConfig | null => ntCreateSidebarConfig(current, {
    items: engine.region(names.main).items,
    topItems: engine.region(names.top).items,
    bottomItems: engine.region(names.bottom).items,
    collapsed: railApplied(),
    ...(mount.outlets ? { outlets: mount.outlets } : {}),
  });

  function offcanvasQuery(value: NtSidebarConfig['offcanvasBelow']): string | null {
    if (value === null) return null;
    return value === 'always' ? '(min-width: 0px)' : ntViewportQuery(value);
  }

  function detach(): void {
    keyboard?.destroy();
    keyboard = null;
    behavior?.destroy();
    behavior = null;
  }

  function attach(next: NtSidebarConfig): void {
    const panel = frame!.querySelector<HTMLElement>('.nt-sidebar-frame__panel')!;
    behavior = ntCreateSidebar({
      sidebar: panel,
      backdrop: frame!.querySelector<HTMLElement>('.nt-sidebar-frame__backdrop'),
      menuToggle: mount.menuToggle ?? null,
      // Groups are engine state; the controller only handles rail titles and the drawer.
      groupTriggerSelector: '[data-nt-sidebar-unmanaged]',
      itemSelector: next.tooltips ? '.nt-sidebar__item' : '[data-nt-sidebar-unmanaged]',
      initialCollapsed: next.collapsed,
      storageKey: null,
      offcanvasQuery: offcanvasQuery(next.offcanvasBelow),
      closeOnNavigate: current.closeOnNavigate !== false,
      onOpenChange: (open) => {
        // The open drawer is a dialog and needs a name; a plain div may not carry one.
        if (open) panel.setAttribute('aria-label', next.labels.navigation);
        else panel.removeAttribute('aria-label');
        if (!rendering) state.setOpen(open);
      },
    });
    keyboard = ntCreateNavKeyboard({
      root: panel,
      selectors: { entry: ENTRY, toggle: '.nt-sidebar__group-trigger, .nt-sidebar__flyout-trigger', nested: '.nt-sidebar__group-items, .nt-sidebar__flyout' },
      onExpand: (itemId, expanded) => {
        const trigger = panel.querySelector<HTMLElement>(`[data-nt-sidebar-flyout][data-nt-nav-id="${CSS.escape(itemId)}"]`);
        if (trigger) {
          if (expanded) openFlyout(trigger, true);
          else closeFlyout(true);
          return;
        }
        const area = panel.querySelector<HTMLElement>(`.nt-sidebar__group-trigger[data-nt-nav-id="${CSS.escape(itemId)}"]`)?.dataset.ntSidebarArea;
        if (area && areaRegion[area]) expandGroup(areaRegion[area]!, itemId, expanded);
      },
    });
    applyWidth();
    if (filterText) applyFilter();
    const reopen = flyout ? panel.querySelector<HTMLElement>(`[data-nt-sidebar-flyout][data-nt-nav-id="${CSS.escape(flyout)}"]`) : null;
    flyout = null;
    if (reopen) openFlyout(reopen, false);
  }

  // Accordion: opening a group closes the other groups in the same list.
  function expandGroup(region: string, itemId: string, expanded: boolean): void {
    if (expanded && current.accordion) {
      const siblings = (views: readonly NtNavView[]): readonly NtNavView[] | null => {
        if (views.some((view) => view.id === itemId)) return views;
        for (const view of views) {
          const found = 'children' in view ? siblings(view.children) : null;
          if (found) return found;
        }
        return null;
      };
      for (const view of siblings(engine.region(region).items) ?? []) {
        if (view.kind === 'group' && view.id !== itemId && view.open) engine.setExpanded(region, view.id, false);
      }
    }
    engine.setExpanded(region, itemId, expanded);
  }

  // Rail submenus. Fixed positioning keeps them out of the scrolling list's clip.
  function openFlyout(trigger: HTMLElement, moveFocus: boolean): void {
    closeFlyout(false);
    const panel = trigger.nextElementSibling as HTMLElement | null;
    const itemId = trigger.dataset.ntNavId;
    if (!panel || !itemId || !win) return;
    flyout = itemId;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.parentElement?.setAttribute('data-state', 'open');
    panel.hidden = false;
    const anchor = trigger.getBoundingClientRect();
    const size = panel.getBoundingClientRect();
    const gap = 8;
    const opensRight = (config?.position !== 'end') !== (win.getComputedStyle(trigger).direction === 'rtl');
    const left = opensRight ? anchor.right + gap : anchor.left - gap - size.width;
    const top = Math.max(gap, Math.min(anchor.top, win.innerHeight - size.height - gap));
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
    if (moveFocus) panel.querySelector<HTMLElement>('a[href], button:not(:disabled)')?.focus({ preventScroll: true });
  }

  function closeFlyout(restoreFocus: boolean): void {
    if (!flyout || !frame) return;
    const trigger = frame.querySelector<HTMLElement>(`[data-nt-sidebar-flyout][data-nt-nav-id="${CSS.escape(flyout)}"]`);
    flyout = null;
    if (!trigger) return;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.parentElement?.setAttribute('data-state', 'closed');
    const panel = trigger.nextElementSibling as HTMLElement | null;
    const inside = Boolean(panel?.contains(doc.activeElement));
    if (panel) panel.hidden = true;
    if (restoreFocus && inside) trigger.focus({ preventScroll: true });
  }

  function applyWidth(): void {
    const handle = frame?.querySelector<HTMLElement>('[data-nt-sidebar-resize]');
    if (!handle || !frame) return;
    const [min, max] = widthBounds();
    if (resizedWidth !== null) {
      resizedWidth = Math.round(Math.min(max, Math.max(min, resizedWidth)));
      frame.style.setProperty('--nt-sidebar-width', `${resizedWidth}px`);
    }
    handle.setAttribute('aria-valuemin', String(min));
    handle.setAttribute('aria-valuemax', String(max));
    handle.setAttribute('aria-valuenow', String(resizedWidth ?? Math.round(frame.getBoundingClientRect().width)));
  }

  function setWidth(next: number, persist: boolean): void {
    resizedWidth = next;
    applyWidth();
    if (!persist) return;
    try {
      widthStorage?.setItem(widthKey, String(resizedWidth));
    } catch {
      // The visible width is already set.
    }
  }

  // Hides entries that do not match; ancestors of a match stay visible and open.
  function applyFilter(): void {
    const nav = frame?.querySelector<HTMLElement>('.nt-sidebar__nav');
    const input = frame?.querySelector<HTMLInputElement>('[data-nt-sidebar-filter]');
    if (!nav || !input) return;
    if (input.value !== filterText) input.value = filterText;
    const words = filterText.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (element: Element): boolean => {
      const text = element.querySelector('.nt-sidebar__item-label, .nt-sidebar__group-label')?.textContent?.toLowerCase() ?? '';
      return words.every((word) => text.includes(word));
    };
    let found = false;
    const visit = (container: Element, keepAll: boolean): boolean => {
      let any = false;
      for (const child of Array.from(container.children)) {
        if (!(child instanceof HTMLElement)) continue;
        let visible: boolean;
        if (child.matches('.nt-sidebar__group')) {
          const trigger = child.firstElementChild!;
          const self = keepAll || matches(trigger);
          const inner = child.querySelector(':scope > .nt-sidebar__group-items > .nt-sidebar__group-inner');
          const nested = inner ? visit(inner, self) : false;
          visible = self || nested;
          child.toggleAttribute('data-nt-sidebar-filtered', words.length > 0 && visible);
          child.querySelector(':scope > .nt-sidebar__group-items')?.toggleAttribute('inert', words.length === 0 && child.dataset.state === 'closed');
        } else if (child.matches('.nt-sidebar__section')) {
          visible = visit(child, keepAll);
        } else if (child.matches('.nt-sidebar__item')) {
          visible = keepAll || matches(child);
        } else {
          if (child.matches('.nt-sidebar__divider')) child.hidden = words.length > 0;
          continue;
        }
        child.hidden = !visible;
        any ||= visible;
      }
      return any;
    };
    found = visit(nav, words.length === 0);
    const empty = frame?.querySelector<HTMLElement>('[data-nt-sidebar-filter-empty]');
    if (empty) empty.hidden = found || words.length === 0;
  }

  // Framework slot content and the frame element survive re-renders.
  function render(): void {
    const next = resolve();
    config = next;
    const wasOpen = behavior?.isOpen ?? false;
    const active = doc.activeElement as HTMLElement | null;
    const focusKey = frame && active && frame.contains(active)
      ? active.dataset.ntNavId ?? (active.hasAttribute('data-nt-sidebar-collapse') ? '[data-nt-sidebar-collapse]' : null)
      : null;
    const slots = new Map<string, Node[]>();
    for (const slotHost of frame?.querySelectorAll<HTMLElement>('[data-nt-sidebar-slot]') ?? []) slots.set(slotHost.dataset.ntSidebarSlot ?? '', Array.from(slotHost.childNodes));
    rendering = true;
    try {
      replace(next, wasOpen, slots);
    } finally {
      rendering = false;
    }
    if (!next) state.setOpen(false);
    else if (wasOpen && !behavior?.isOpen) state.setOpen(false);
    if (frame && focusKey) {
      const target = focusKey.startsWith('[')
        ? frame.querySelector<HTMLElement>(focusKey)
        : frame.querySelector<HTMLElement>(`[data-nt-nav-id="${CSS.escape(focusKey)}"]`);
      target?.focus({ preventScroll: true });
    }
    if (frame) mount.onRender?.(frame);
  }

  function replace(next: NtSidebarConfig | null, wasOpen: boolean, slots: Map<string, Node[]>): void {
    detach();
    if (!next) {
      frame?.remove();
      frame = null;
      return;
    }
    const template = doc.createElement('template');
    template.innerHTML = ntRenderSidebar(next, { icons: engine.icons });
    const fresh = template.content.firstElementChild as HTMLElement;
    if (!frame) {
      host.replaceChildren(fresh);
      frame = fresh;
    } else {
      for (const attribute of Array.from(frame.attributes)) if (!fresh.hasAttribute(attribute.name)) frame.removeAttribute(attribute.name);
      for (const attribute of Array.from(fresh.attributes)) frame.setAttribute(attribute.name, attribute.value);
      frame.replaceChildren(...Array.from(fresh.childNodes));
    }
    for (const [name, nodes] of slots) frame.querySelector(`[data-nt-sidebar-slot="${name}"]`)?.append(...nodes);
    attach(next);
    if (wasOpen) behavior?.open();
  }

  const onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !frame?.contains(target)) return;
    if (target.closest('[data-nt-sidebar-collapse]')) {
      state.toggleCollapsed();
      return;
    }
    const action = target.closest<HTMLElement>('[data-nt-sidebar-action]')?.dataset.ntSidebarAction;
    if (action) {
      mount.onAction?.(action);
      return;
    }
    const brand = target.closest<HTMLAnchorElement>('a[data-nt-sidebar-internal]');
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (brand) {
      const href = brand.getAttribute('href');
      if (plain && href && mount.onNavigate?.(href)) event.preventDefault();
      return;
    }
    const element = target.closest<HTMLElement>('[data-nt-nav-id]');
    if (element?.hasAttribute('data-nt-sidebar-flyout')) {
      event.preventDefault();
      if (element.getAttribute('aria-expanded') === 'true') closeFlyout(true);
      else openFlyout(element, event.detail === 0);
      return;
    }
    const area = element?.dataset.ntSidebarArea;
    if (!element || !area || !areaRegion[area]) return;
    if (element.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    const region = areaRegion[area]!;
    const itemId = element.dataset.ntNavId!;
    const view = engine.find(region, itemId);
    if (!view || view.kind === 'link') return;
    if (view.kind === 'route' && !plain) return;
    if (view.kind === 'group') {
      event.preventDefault();
      if (!view.disabled) expandGroup(region, itemId, !view.open);
      return;
    }
    const result = engine.activate(region, itemId, event);
    if (result === 'navigated' || result === 'action') closeFlyout(false);
    if (result === 'navigated' || result === 'action' || result === 'toggled') event.preventDefault();
    if (result === 'navigated' && behavior?.isOpen && current.closeOnNavigate !== false) behavior.close({ restoreFocus: false });
  };

  const onPointerOutside = (event: PointerEvent): void => {
    if (!flyout || !(event.target instanceof Element)) return;
    if (!event.target.closest('.nt-sidebar__group--flyout[data-state="open"]') || !frame?.contains(event.target)) closeFlyout(false);
  };

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && flyout) {
      event.preventDefault();
      event.stopPropagation();
      closeFlyout(true);
      return;
    }
    const handle = event.target instanceof HTMLElement && event.target.hasAttribute('data-nt-sidebar-resize') ? event.target : null;
    if (!handle || !frame || !win) return;
    const [min, max] = widthBounds();
    const now = frame.getBoundingClientRect().width;
    const outward = (config?.position !== 'end') !== (win.getComputedStyle(frame).direction === 'rtl') ? 'ArrowRight' : 'ArrowLeft';
    const inward = outward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
    const next = event.key === outward ? now + 16 : event.key === inward ? now - 16 : event.key === 'Home' ? min : event.key === 'End' ? max : null;
    if (next === null) return;
    event.preventDefault();
    setWidth(next, true);
  };

  const onFocusOut = (event: FocusEvent): void => {
    if (!flyout || rendering || !(event.relatedTarget instanceof Element)) return;
    if (!event.relatedTarget.closest('.nt-sidebar__group--flyout[data-state="open"]')) closeFlyout(false);
  };

  const onInput = (event: Event): void => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.hasAttribute('data-nt-sidebar-filter')) return;
    filterText = event.target.value;
    applyFilter();
  };

  const onPointerDown = (event: PointerEvent): void => {
    const handle = event.target instanceof HTMLElement && event.target.hasAttribute('data-nt-sidebar-resize') ? event.target : null;
    if (!handle || !frame || !win || event.button !== 0) return;
    event.preventDefault();
    const start = event.clientX;
    const width = frame.getBoundingClientRect().width;
    const sign = (config?.position !== 'end') !== (win.getComputedStyle(frame).direction === 'rtl') ? 1 : -1;
    handle.setPointerCapture(event.pointerId);
    frame.setAttribute('data-nt-resizing', '');
    const move = (next: PointerEvent): void => setWidth(width + (next.clientX - start) * sign, false);
    const end = (): void => {
      handle.removeEventListener('pointermove', move);
      frame?.removeAttribute('data-nt-resizing');
      if (resizedWidth !== null) setWidth(resizedWidth, true);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', end, { once: true });
  };

  const closeOnViewportChange = (): void => closeFlyout(false);

  const onAutoChange = (): void => state.setAutoCollapsed(Boolean(autoQuery?.matches));
  const onDrawerChange = (): void => {
    if (!destroyed && config && railApplied() !== config.collapsed) render();
  };
  function watchDrawer(): void {
    drawerQuery?.removeEventListener?.('change', onDrawerChange);
    drawerQuery = null;
    const query = offcanvasQuery(ntCreateSidebarConfig(current)?.offcanvasBelow ?? null);
    if (!query || !win?.matchMedia) return;
    drawerQuery = win.matchMedia(query);
    drawerQuery.addEventListener?.('change', onDrawerChange);
  }

  function watchAuto(): void {
    autoQuery?.removeEventListener?.('change', onAutoChange);
    autoQuery = null;
    const below = current.autoCollapseBelow;
    if (below && win?.matchMedia && NT_VIEWPORTS[below] !== undefined) {
      autoQuery = win.matchMedia(ntViewportQuery(below));
      autoQuery.addEventListener?.('change', onAutoChange);
    }
    onAutoChange();
  }

  const stopState = state.subscribe((snapshot) => {
    mount.onStateChange?.(snapshot);
    if (!destroyed && config && railApplied() !== config.collapsed) render();
  });
  const stopRegions = [names.main, names.top, names.bottom].map((name) => engine.subscribe(name, () => { if (!destroyed) render(); }));
  host.addEventListener('click', onClick);
  host.addEventListener('keydown', onKeydown);
  host.addEventListener('focusout', onFocusOut);
  host.addEventListener('input', onInput);
  host.addEventListener('pointerdown', onPointerDown);
  doc.addEventListener('pointerdown', onPointerOutside, true);
  win?.addEventListener('resize', closeOnViewportChange);
  watchDrawer();
  render();
  watchAuto();

  return {
    get frame() {
      return frame!;
    },
    state,
    get config() {
      return config;
    },
    setCollapsed: (collapsed) => state.setCollapsed(collapsed),
    toggleCollapsed: () => state.toggleCollapsed(),
    open: () => behavior?.open(),
    close: () => behavior?.close(),
    toggle: () => behavior?.toggle(),
    update(next) {
      if (destroyed) throw new Error('ntMountSidebar: destroyed.');
      current = { ...next, id };
      watchDrawer();
      watchAuto();
      render();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopState();
      for (const stop of stopRegions) stop();
      autoQuery?.removeEventListener?.('change', onAutoChange);
      drawerQuery?.removeEventListener?.('change', onDrawerChange);
      host.removeEventListener('click', onClick);
      host.removeEventListener('keydown', onKeydown);
      host.removeEventListener('focusout', onFocusOut);
      host.removeEventListener('input', onInput);
      host.removeEventListener('pointerdown', onPointerDown);
      doc.removeEventListener('pointerdown', onPointerOutside, true);
      win?.removeEventListener('resize', closeOnViewportChange);
      detach();
      host.replaceChildren();
      mounted.delete(host);
    },
  };
}
