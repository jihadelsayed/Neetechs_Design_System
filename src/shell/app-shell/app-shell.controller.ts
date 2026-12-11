import type { NtNavigationEngine } from '../../navigation/engine.js';
import { ntMountHeader } from '../header/unified-header.controller.js';
import type { NtHeaderController } from '../header/unified-header.types.js';
import { ntMountSidebar, type NtSidebarMount } from '../sidebar/sidebar.mount.js';
import { ntMountFooter, type NtFooterMount } from '../footer/footer.mount.js';
import { ntCreateShellConfig, ntRenderAppShell } from './app-shell.render.js';
import type { NtShellMount, NtShellMountOptions, NtShellOptions, NtShellSlot } from './app-shell.types.js';

const mounted = new WeakSet<HTMLElement>();

/** What decides the shell's structure; a change remounts, anything else updates in place. */
function shape(options: NtShellOptions): string {
  return JSON.stringify([
    options.id ?? null,
    Boolean(options.header),
    Boolean(options.sidebar && options.sidebar.enabled !== false),
    options.sidebar?.position ?? null,
    options.sidebar?.variant ?? null,
    options.sidebar?.offcanvasBelow ?? null,
    Boolean(options.footer && options.footer.enabled !== false),
    options.slots ?? null,
    options.direction ?? null,
  ]);
}

/**
 * Renders the application shell into root and mounts each region with its
 * own controller: ntMountHeader, ntMountSidebar and ntMountFooter, exactly
 * as they mount standalone. The shell adds only the skip link, the menu
 * button that opens the sidebar drawer, and its slots. destroy() releases
 * every region controller and shell listener.
 */
export function ntMountAppShell(root: HTMLElement, engine: NtNavigationEngine | null, options: NtShellOptions = {}, mount: NtShellMountOptions = {}): NtShellMount {
  if (!root.isConnected) throw new Error('ntMountAppShell: root must be connected.');
  if (mounted.has(root)) throw new Error('ntMountAppShell: root already mounted.');
  if (options.sidebar && !engine) throw new Error('ntMountAppShell: a sidebar needs a navigation engine.');
  if (options.footer && !engine) throw new Error('ntMountAppShell: a footer needs a navigation engine.');
  mounted.add(root);
  const doc = root.ownerDocument;
  let current = options;
  let currentShape = '';
  let header: NtHeaderController | null = null;
  let sidebar: NtSidebarMount | null = null;
  let footer: NtFooterMount | null = null;
  let destroyed = false;

  const query = <T extends HTMLElement>(selector: string): T | null => root.querySelector<T>(selector);
  const main = (): HTMLElement => query<HTMLElement>('main.nt-app-shell__content')!;

  function unmountRegions(): void {
    header?.destroy();
    sidebar?.destroy();
    footer?.destroy();
    header = null;
    sidebar = null;
    footer = null;
  }

  function build(): void {
    // Shell slot content (framework nodes) survives a structural re-render.
    const kept = new Map<string, Node[]>();
    for (const host of root.querySelectorAll<HTMLElement>('[data-nt-shell-slot]')) kept.set(host.dataset.ntShellSlot ?? '', Array.from(host.childNodes));
    unmountRegions();
    const config = ntCreateShellConfig(current, engine, {
      ...(mount.sidebar?.regions ? { sidebarRegions: mount.sidebar.regions } : {}),
      ...(mount.footer?.regions ? { footerRegions: mount.footer.regions } : {}),
    });
    const template = doc.createElement('template');
    template.innerHTML = ntRenderAppShell(config, engine ? { icons: engine.icons } : {});
    root.replaceChildren(template.content);
    for (const [name, nodes] of kept) query(`[data-nt-shell-slot="${name as NtShellSlot}"]`)?.append(...nodes);

    const headerHost = query<HTMLElement>('[data-nt-shell-region="header"]');
    if (headerHost && config.header) header = ntMountHeader(headerHost, config.header, mount.header);
    const sidebarHost = query<HTMLElement>('[data-nt-shell-region="sidebar"]');
    if (sidebarHost && current.sidebar && engine) {
      sidebar = ntMountSidebar(sidebarHost, engine, current.sidebar, { ...mount.sidebar, menuToggle: query<HTMLElement>('[data-nt-shell-menu]') });
    }
    const footerHost = query<HTMLElement>('[data-nt-shell-region="footer"]');
    if (footerHost && current.footer && engine) footer = ntMountFooter(footerHost, engine, current.footer, mount.footer ?? {});
    currentShape = shape(current);
    mount.onRender?.(root);
  }

  function refreshLabels(): void {
    const config = ntCreateShellConfig({ ...current, header: null, sidebar: null, footer: null });
    const skip = query<HTMLAnchorElement>('[data-nt-shell-skip]');
    if (skip) skip.textContent = config.labels.skipLink;
    query<HTMLElement>('[data-nt-shell-menu]')?.setAttribute('aria-label', config.labels.openNavigation);
    query<HTMLElement>('.nt-app-shell__aside')?.setAttribute('aria-label', config.labels.aside);
  }

  // The skip link moves focus without changing the URL, so application routers are not involved.
  const onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target.closest('[data-nt-shell-skip]') : null;
    if (!target || !root.contains(target)) return;
    event.preventDefault();
    main().focus();
  };

  root.addEventListener('click', onClick);
  build();

  return {
    root,
    get header() {
      return header;
    },
    get sidebar() {
      return sidebar;
    },
    get footer() {
      return footer;
    },
    get main() {
      return main();
    },
    update(next) {
      if (destroyed) throw new Error('ntMountAppShell: destroyed.');
      if (next.sidebar && !engine) throw new Error('ntMountAppShell: a sidebar needs a navigation engine.');
      if (next.footer && !engine) throw new Error('ntMountAppShell: a footer needs a navigation engine.');
      current = next;
      if (shape(next) !== currentShape) {
        build();
        return;
      }
      if (header && next.header) header.update(next.header);
      if (sidebar && next.sidebar) sidebar.update(next.sidebar);
      if (footer && next.footer) footer.update(next.footer);
      refreshLabels();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unmountRegions();
      root.removeEventListener('click', onClick);
      root.replaceChildren();
      mounted.delete(root);
    },
  };
}
