import { ntCreateSidebar, type NtSidebarController as NtSidebarBehavior } from '../../behaviors/sidebar.js';
import { NT_VIEWPORTS, ntViewportQuery } from '../../behaviors/viewport.js';
import { ntCreateNavKeyboard, type NtNavKeyboardController } from '../../navigation/keyboard.js';
import type { NtNavigationEngine } from '../../navigation/engine.js';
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

  const resolve = (): NtSidebarConfig | null => ntCreateSidebarConfig(current, {
    items: engine.region(names.main).items,
    topItems: engine.region(names.top).items,
    bottomItems: engine.region(names.bottom).items,
    collapsed: state.get().rail,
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
      selectors: { entry: ENTRY, toggle: '.nt-sidebar__group-trigger', nested: '.nt-sidebar__group-items' },
      onExpand: (itemId, expanded) => {
        const area = panel.querySelector<HTMLElement>(`.nt-sidebar__group-trigger[data-nt-nav-id="${CSS.escape(itemId)}"]`)?.dataset.ntSidebarArea;
        if (area && areaRegion[area]) engine.setExpanded(areaRegion[area]!, itemId, expanded);
      },
    });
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
    const result = engine.activate(region, itemId, event);
    if (result === 'navigated' || result === 'action' || result === 'toggled') event.preventDefault();
    if (result === 'navigated' && behavior?.isOpen && current.closeOnNavigate !== false) behavior.close({ restoreFocus: false });
  };

  const onAutoChange = (): void => state.setAutoCollapsed(Boolean(autoQuery?.matches));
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
    if (!destroyed && config && snapshot.rail !== config.collapsed) render();
  });
  const stopRegions = [names.main, names.top, names.bottom].map((name) => engine.subscribe(name, () => { if (!destroyed) render(); }));
  host.addEventListener('click', onClick);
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
      watchAuto();
      render();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopState();
      for (const stop of stopRegions) stop();
      autoQuery?.removeEventListener?.('change', onAutoChange);
      host.removeEventListener('click', onClick);
      detach();
      host.replaceChildren();
      mounted.delete(host);
    },
  };
}
