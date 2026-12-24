import type { NtHeaderConfig, NtHeaderController, NtHeaderMountOptions } from '../header/unified-header.types.js';
import type { NtConfigurableSidebarOptions, NtSidebarConfig, NtSidebarRegion, NtSidebarRegionNames } from '../sidebar/sidebar.types.js';
import type { NtFooterConfig, NtFooterOptions, NtFooterRegionNames, NtFooterSlot } from '../footer/footer.types.js';
import type { NtSidebarMount, NtSidebarMountOptions } from '../sidebar/sidebar.mount.js';
import type { NtFooterMount, NtFooterMountOptions } from '../footer/footer.mount.js';

/**
 * Slots the shell itself provides: banner (above the header), toolbar
 * (breadcrumbs and page actions under it), secondary (section navigation
 * before the content), content (main), aside (complementary column) and
 * status (status bar at the end).
 */
export type NtShellSlot = 'banner' | 'toolbar' | 'secondary' | 'content' | 'aside' | 'status';

/**
 * Page layouts. Each is a preset of width, scrolling and default regions;
 * every setting can be overridden.
 */
export type NtShellLayout = 'workspace' | 'dashboard' | 'public' | 'documentation' | 'settings' | 'split' | 'centered' | 'fullscreen' | 'embedded' | 'auth';

/** full: edge to edge. wide and readable: centered columns. centered: a small column in the middle of the page. */
export type NtShellContentWidth = 'full' | 'wide' | 'readable' | 'centered';

/** page: the document scrolls. regions: the shell fills the viewport and main, secondary and aside scroll on their own. */
export type NtShellScroll = 'page' | 'regions';

export interface NtShellLabels {
  readonly skipLink: string;
  /** Accessible name of the aside landmark. */
  readonly aside: string;
  /** The menu button that opens the sidebar drawer. */
  readonly openNavigation: string;
  /** Accessible name of the secondary slot. Default "Section". */
  readonly secondary?: string;
}

/** Fully resolved shell renderer input. Build it with ntCreateShellConfig. */
export interface NtShellConfig {
  readonly id: string;
  readonly labels: NtShellLabels;
  /** Each region renders with its own pure renderer; null removes the region (and its grid track). */
  readonly header: NtHeaderConfig | null;
  readonly sidebar: NtSidebarConfig | null;
  readonly footer: NtFooterConfig | null;
  readonly slots: Readonly<Partial<Record<NtShellSlot, boolean>>>;
  readonly layout?: NtShellLayout;
  readonly contentWidth?: NtShellContentWidth;
  readonly scroll?: NtShellScroll;
  readonly direction?: 'ltr' | 'rtl';
}

/** Developer-facing shell options. The shell is opt-in: every region also works on its own. */
export interface NtShellOptions {
  readonly id?: string;
  readonly labels?: Partial<NtShellLabels>;
  /** A resolved header (ntCreateHeaderConfig); null or omitted for none. */
  readonly header?: NtHeaderConfig | null;
  /** Sidebar options (ntMountSidebar); null or enabled: false for none. */
  readonly sidebar?: NtConfigurableSidebarOptions | null;
  /** Footer options (ntMountFooter); null or enabled: false for none. */
  readonly footer?: NtFooterOptions | null;
  /** Default 'workspace'. */
  readonly layout?: NtShellLayout;
  readonly contentWidth?: NtShellContentWidth;
  readonly scroll?: NtShellScroll;
  /** Shell slots to render. content is on by default; the others are off. */
  readonly slots?: Partial<Record<NtShellSlot, boolean>>;
  readonly direction?: 'ltr' | 'rtl';
}

export interface NtShellContentOptions {
  readonly sidebarRegions?: NtSidebarRegionNames;
  readonly footerRegions?: NtFooterRegionNames;
  /** Rail state for server rendering. */
  readonly sidebarCollapsed?: boolean;
  readonly sidebarOutlets?: Partial<Record<NtSidebarRegion, 'append' | 'replace'>>;
  readonly footerOutlets?: Partial<Record<NtFooterSlot, 'append' | 'replace'>>;
}

export interface NtShellMountOptions {
  readonly header?: NtHeaderMountOptions;
  /** Sidebar mount options; the shell supplies menuToggle. */
  readonly sidebar?: Omit<NtSidebarMountOptions, 'menuToggle'>;
  readonly footer?: NtFooterMountOptions;
  /** Called after the shell markup is rendered, e.g. to fill shell slots. */
  readonly onRender?: (root: HTMLElement) => void;
}

export interface NtShellMount {
  readonly root: HTMLElement;
  readonly header: NtHeaderController | null;
  readonly sidebar: NtSidebarMount | null;
  readonly footer: NtFooterMount | null;
  /** The main landmark. */
  readonly main: HTMLElement;
  /** Re-render the shell with new options. Regions are remounted only when they are added or removed. */
  update(options: NtShellOptions): void;
  /** Release every region controller and shell listener. Safe to call twice. */
  destroy(): void;
}
