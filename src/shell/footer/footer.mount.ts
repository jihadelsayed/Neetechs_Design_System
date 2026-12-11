import type { NtNavigationEngine } from '../../navigation/engine.js';
import { NT_FOOTER_REGIONS, ntCreateFooterConfig } from './footer.configure.js';
import { ntRenderFooter } from './footer.render.js';
import type { NtFooterConfig, NtFooterOptions, NtFooterRegionNames, NtFooterSlot } from './footer.types.js';

export interface NtFooterMountOptions {
  /** Engine region names (give each footer instance its own). Default NT_FOOTER_REGIONS. */
  readonly regions?: NtFooterRegionNames;
  /** Slots with framework-rendered content (kept across re-renders). */
  readonly outlets?: Partial<Record<NtFooterSlot, 'append' | 'replace'>>;
  /** Internal brand link: return true when the application router handled it. */
  readonly onNavigate?: (href: string) => boolean;
  /** Called after every render, e.g. to project framework slot content. */
  readonly onRender?: (footer: HTMLElement | null) => void;
}

export interface NtFooterMount {
  readonly config: NtFooterConfig | null;
  /** Replace the footer options at runtime. */
  update(options: NtFooterOptions): void;
  destroy(): void;
}

const mounted = new WeakSet<HTMLElement>();

/**
 * Renders a configurable footer into host and keeps it in step with the
 * navigation engine: route entries navigate through the engine router,
 * actions run registered callbacks, and menu changes re-render. Framework
 * slot content is kept across re-renders.
 */
export function ntMountFooter(host: HTMLElement, engine: NtNavigationEngine, options: NtFooterOptions = {}, mount: NtFooterMountOptions = {}): NtFooterMount {
  if (mounted.has(host)) throw new Error('ntMountFooter: host already mounted.');
  mounted.add(host);
  const doc = host.ownerDocument;
  const names = mount.regions ?? NT_FOOTER_REGIONS;
  const areaRegion: Record<string, string> = { main: names.main, legal: names.legal, social: names.social };
  let current = options;
  let config: NtFooterConfig | null = null;
  let destroyed = false;

  function render(): void {
    config = ntCreateFooterConfig(current, {
      columns: engine.region(names.main).items,
      legal: engine.region(names.legal).items,
      social: engine.region(names.social).items,
      ...(mount.outlets ? { outlets: mount.outlets } : {}),
    });
    const slots = new Map<string, Node[]>();
    for (const slotHost of host.querySelectorAll<HTMLElement>('[data-nt-footer-slot]')) slots.set(slotHost.dataset.ntFooterSlot ?? '', Array.from(slotHost.childNodes));
    const active = doc.activeElement as HTMLElement | null;
    const focusId = active && host.contains(active) ? active.dataset.ntNavId ?? null : null;
    if (!config) {
      host.replaceChildren();
    } else {
      const template = doc.createElement('template');
      template.innerHTML = ntRenderFooter(config, { icons: engine.icons });
      host.replaceChildren(template.content);
      for (const [name, nodes] of slots) host.querySelector(`[data-nt-footer-slot="${name}"]`)?.append(...nodes);
      if (focusId) host.querySelector<HTMLElement>(`[data-nt-nav-id="${CSS.escape(focusId)}"]`)?.focus({ preventScroll: true });
    }
    mount.onRender?.(host.querySelector<HTMLElement>('footer'));
  }

  const onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !host.contains(target)) return;
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const brand = target.closest<HTMLAnchorElement>('a[data-nt-footer-internal]');
    if (brand) {
      const href = brand.getAttribute('href');
      if (plain && href && mount.onNavigate?.(href)) event.preventDefault();
      return;
    }
    const element = target.closest<HTMLElement>('[data-nt-nav-id]');
    const region = element?.dataset.ntFooterArea ? areaRegion[element.dataset.ntFooterArea] : undefined;
    if (!element || !region) return;
    if (element.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    const view = engine.find(region, element.dataset.ntNavId!);
    if (!view || view.kind === 'link' || (view.kind === 'route' && !plain)) return;
    const result = engine.activate(region, view.id, event);
    if (result === 'navigated' || result === 'action') event.preventDefault();
  };

  const stops = [names.main, names.legal, names.social].map((name) => engine.subscribe(name, () => { if (!destroyed) render(); }));
  host.addEventListener('click', onClick);
  render();

  return {
    get config() {
      return config;
    },
    update(next) {
      if (destroyed) throw new Error('ntMountFooter: destroyed.');
      current = next;
      render();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const stop of stops) stop();
      host.removeEventListener('click', onClick);
      host.replaceChildren();
      mounted.delete(host);
    },
  };
}
