import type { NtHeaderIcon } from './unified-header.icons.js';

/** Framework-independent configuration for the Neetechs global header.
 * All labels and destinations are supplied by the application. No auth tokens,
 * permission decisions, router objects or raw HTML belong in this contract.
 */
export interface NtHeaderBrand {
  readonly label: string;
  readonly href: string;
  readonly logoUrl?: string;
  /** Compact Neetechs product mark when no custom image is supplied. */
  readonly monogram?: boolean;
  readonly appName?: string;
  readonly subtitle?: string;
  /** Allow the application router to handle unmodified internal link clicks. */
  readonly internal?: boolean;
  /** full (logo and text, default), logo (logo only, name kept for screen readers) or text. */
  readonly display?: NtHeaderBrandDisplay;
  /** Intrinsic logo size in CSS pixels; sets the aspect ratio so the header does not shift while it loads. */
  readonly logoWidth?: number;
  readonly logoHeight?: number;
  /** Rendered logo height step, from the icon size scale. Default 'md'. */
  readonly logoSize?: NtHeaderLogoSize;
  /** Per-theme logo URLs; themes without a variant use logoUrl. */
  readonly logoVariants?: NtHeaderLogoVariants;
  /** Secondary "Neetechs" platform label beside a custom application brand. */
  readonly platformLabel?: string;
}

export type NtHeaderBrandDisplay = 'full' | 'logo' | 'text';

export type NtHeaderLogoSize = 'sm' | 'md' | 'lg' | 'xl';

export interface NtHeaderLogoVariants {
  readonly light?: string;
  readonly dark?: string;
  readonly 'high-contrast'?: string;
}

/** Count or status shown beside an entry; label is the spoken form (e.g. "3 unread"). */
export interface NtHeaderBadge {
  readonly value: number | string;
  readonly label?: string;
}

interface NtHeaderItemBase {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly icon?: NtHeaderIcon;
  readonly disabled?: boolean;
  readonly badge?: NtHeaderBadge;
}

export interface NtHeaderLink extends NtHeaderItemBase {
  readonly kind: 'link';
  readonly href: string;
  readonly internal?: boolean;
  readonly current?: boolean;
  /** Open in a new tab; rel="noopener noreferrer" is always added. */
  readonly newTab?: boolean;
}

export interface NtHeaderAction extends NtHeaderItemBase {
  readonly kind: 'action';
  /** Stable action identifier handled by the application, not a URL. */
  readonly action: string;
  readonly danger?: boolean;
}

export type NtHeaderEntry = NtHeaderLink | NtHeaderAction;

export interface NtHeaderGroup extends NtHeaderItemBase {
  readonly kind: 'group';
  readonly children: readonly NtHeaderEntry[];
  /** Labelled submenus shown after children inside the same panel. */
  readonly sections?: readonly NtHeaderSection[];
  readonly current?: boolean;
}

/** A labelled list inside a dropdown panel (a nested submenu level). */
export interface NtHeaderSection {
  readonly id: string;
  readonly label: string;
  readonly children: readonly NtHeaderEntry[];
}

export type NtHeaderNavItem = NtHeaderEntry | NtHeaderGroup;

export interface NtHeaderIdentity {
  readonly name: string;
  readonly email?: string;
  readonly avatarUrl?: string;
  readonly fallbackAvatarUrl?: string;
  /** Extra account line supplied by the host, e.g. organization or plan owner. */
  readonly detail?: string;
  /** Subscription status supplied by the host. Rendered as text, never inferred. */
  readonly subscription?: NtHeaderSubscription;
}

export interface NtHeaderSubscription {
  readonly label: string;
  readonly tone?: 'neutral' | 'success' | 'warning' | 'danger';
}

/** Loading is deliberately distinct from guest to avoid flashing login actions. */
export type NtHeaderAccount =
  | { readonly state: 'loading' }
  | { readonly state: 'guest'; readonly items: readonly NtHeaderEntry[] }
  | { readonly state: 'authenticated'; readonly identity: NtHeaderIdentity; readonly items: readonly NtHeaderEntry[] }
  /** The session service could not be reached. The message must not claim an HTTP status. */
  | { readonly state: 'unavailable'; readonly message: string; readonly items: readonly NtHeaderEntry[] }
  /** The host determined the session ended; offer sign-in again via items. */
  | { readonly state: 'expired'; readonly message: string; readonly items: readonly NtHeaderEntry[] };

export interface NtHeaderLabels {
  readonly primaryNavigation: string;
  readonly mobileNavigation: string;
  readonly openNavigation: string;
  readonly closeNavigation: string;
  readonly account: string;
  readonly accountLoading: string;
  readonly help?: string;
  readonly settings?: string;
  /** Spoken suffix for links that open a new tab, e.g. "opens in a new tab". */
  readonly newTab?: string;
  /** Trigger of the menu holding navigation entries that do not fit. Default "More". */
  readonly more?: string;
}

export interface NtHeaderChoice {
  readonly id: string;
  readonly label: string;
  /** Action identifier handled by the host (theme or language, for example). */
  readonly action: string;
  readonly disabled?: boolean;
  /** Short code shown beside the label, for example a language code ("sv"). */
  readonly code?: string;
  /** Second line, for example the language name in the current language. */
  readonly description?: string;
  /** BCP 47 tag of the label's own language, so it is spoken and shaped correctly. */
  readonly lang?: string;
  /**
   * Render the choice as a link to this URL (a localized route). Without an
   * onAction handler the browser follows it; it also works before hydration.
   */
  readonly href?: string;
}

export interface NtHeaderChoiceMenu {
  readonly label: string;
  readonly selectedId: string;
  readonly choices: readonly NtHeaderChoice[];
  /** Show the selected choice (label and code) on the control instead of the menu label. */
  readonly showSelected?: boolean;
  /** Render a filter field above the choices, for long lists. */
  readonly filter?: { readonly label: string; readonly emptyLabel: string };
}

/** Optional host-owned notification summary. No fetching or read-state mutation in UI. */
export interface NtHeaderNotifications {
  readonly label: string;
  /** Localized accessible summary, e.g. "Notifications, 3 unread". */
  readonly accessibleLabel?: string;
  readonly unreadCount?: number;
  readonly emptyLabel: string;
  readonly items: readonly NtHeaderEntry[];
}

/** Structured application extension slots; no raw HTML or executable configuration. */
export interface NtHeaderSlots {
  /** App-owned workspace selector, visible in desktop navigation and mobile drawer. */
  readonly workspace?: NtHeaderGroup;
  /** Additional app-owned links/actions, shown in desktop chrome and mobile drawer. */
  readonly contextualActions?: readonly NtHeaderEntry[];
  /**
   * Empty host elements (data-nt-header-slot) for framework-rendered content.
   * 'append' keeps the region's default content; 'replace' renders only the slot.
   */
  readonly outlets?: Partial<Record<NtHeaderRegion, 'append' | 'replace'>>;
}

/** The five configurable header regions. */
export type NtHeaderRegion = 'brand' | 'navigation' | 'search' | 'actions' | 'account';

/** Every variant uses the same renderer, controller and styles. */
export type NtHeaderVariant = 'dashboard' | 'public' | 'minimal' | 'auth' | 'transparent' | 'compact' | 'custom';

/**
 * Global search entry point. 'action' renders a button the host handles
 * (command palette, search overlay); 'form' submits a GET query to href.
 */
export type NtHeaderSearch =
  | { readonly kind: 'action'; readonly label: string; readonly action: string; readonly shortcut?: string }
  | { readonly kind: 'form'; readonly label: string; readonly href: string; readonly param?: string; readonly placeholder?: string; readonly value?: string };

export interface NtHeaderConfig {
  /** Unique, stable within the document, identical on server and client. */
  readonly id: string;
  readonly brand: NtHeaderBrand;
  readonly navigation: readonly NtHeaderNavItem[];
  readonly labels: NtHeaderLabels;
  /** Omit the account control entirely for public or auth-only layouts. */
  readonly account?: NtHeaderAccount;
  readonly appearance?: NtHeaderChoiceMenu;
  readonly language?: NtHeaderChoiceMenu;
  readonly appSwitcher?: NtHeaderGroup;
  readonly notifications?: NtHeaderNotifications;
  readonly actions?: readonly NtHeaderEntry[];
  readonly slots?: NtHeaderSlots;
  readonly search?: NtHeaderSearch;
  readonly help?: NtHeaderGroup;
  readonly settings?: NtHeaderEntry;
  /** Regions set to false are not rendered. Omitted regions render when they have content. */
  readonly regions?: Partial<Record<NtHeaderRegion, boolean>>;
  readonly variant?: NtHeaderVariant;
  readonly presentation?: 'standard' | 'sticky' | 'fixed' | 'embedded';
  readonly direction?: 'ltr' | 'rtl';
}

export interface NtHeaderActivation {
  readonly id: string;
  readonly action: string;
}

export interface NtHeaderNavigation {
  readonly id: string;
  readonly href: string;
}

/** Trusted host integration; kept separate from serializable SSR config. */
export interface NtHeaderMountOptions {
  /** Handle action identifiers (logout, theme, etc.) in the host. */
  /** Return true to stop the browser following a choice's href. */
  readonly onAction?: (activation: NtHeaderActivation) => void | boolean;
  /** Return true only when an unmodified internal navigation was handled. */
  readonly onNavigate?: (navigation: NtHeaderNavigation) => boolean;
}

export interface NtHeaderController {
  readonly root: HTMLElement;
  /** Replace the full snapshot, including auth state. Instance ID is immutable. */
  update(config: NtHeaderConfig): void;
  closeMenus(): void;
  /** Release all listeners and owned overlay resources. Safe to call twice. */
  destroy(): void;
}
