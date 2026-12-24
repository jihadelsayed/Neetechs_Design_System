/*
 * Shared navigation model. One configuration format feeds the header,
 * sidebar, footer, mobile navigation, menus and breadcrumbs.
 *
 * Input types (Nt*Input) describe what applications and remote
 * configuration may supply: `kind` may be omitted and is inferred. The
 * normalizer turns input into strict nodes (NtNavNode), a discriminated
 * union on `kind`, so invalid combinations (a route and an action, a
 * divider with children) cannot exist past validation.
 *
 * Nothing here is executable: actions and conditions are names of
 * callbacks the application registers in code.
 */

export type NtNavBadgeTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'highlight';

export interface NtNavBadge {
  /** A count or a short text ("New"). Counts above `max` render as "max+". */
  readonly value: number | string;
  readonly tone?: NtNavBadgeTone;
  /** Accessible text, for example "3 unread". Defaults to the value. */
  readonly label?: string;
  /** Default 99. */
  readonly max?: number;
  /** Show a status dot in the tone instead of the value; the label is still spoken. */
  readonly dot?: boolean;
}

/**
 * UI visibility rules. These hide entries the user cannot use; they are not
 * authorization. The backend still checks every request.
 */
export interface NtNavVisibility {
  /** true: signed-in users only. false: signed-out users only. */
  readonly authenticated?: boolean;
  /** Every listed permission is required. */
  readonly permissions?: readonly string[];
  /** At least one listed permission is required. */
  readonly anyPermissions?: readonly string[];
  /** At least one listed role is required. */
  readonly roles?: readonly string[];
  /** Every listed feature flag must be on. */
  readonly flags?: readonly string[];
  /** Names of conditions the application registered; all must return true. */
  readonly conditions?: readonly string[];
}

export type NtNavLinkTarget = '_self' | '_blank';

interface NtNavItemInputBase {
  readonly id: string;
  readonly label: string;
  /** Translation key; the engine's `translate` resolves it, `label` is the fallback. */
  readonly labelKey?: string;
  readonly description?: string;
  /** Registered icon name. */
  readonly icon?: string;
  readonly tooltip?: string;
  readonly badge?: NtNavBadge;
  readonly disabled?: boolean;
  readonly hidden?: boolean;
  readonly visibleWhen?: NtNavVisibility;
  /** Application class names (not `nt-` prefixed), space separated, at most five. */
  readonly className?: string;
}

/** An in-application route handled by the application router. */
export interface NtNavRouteInput extends NtNavItemInputBase {
  readonly kind?: 'route';
  readonly route: string;
  /** Active only on an exact match. Default false (prefix match on path segments). */
  readonly exact?: boolean;
  /** Other paths that also make this item active. */
  readonly activeRoutes?: readonly string[];
}

/** A plain link: another site, a document, mailto or tel. Loads a new page. */
export interface NtNavLinkInput extends NtNavItemInputBase {
  readonly kind?: 'link';
  readonly href: string;
  readonly target?: NtNavLinkTarget;
}

/** Runs a callback the application registered under `action`. */
export interface NtNavActionInput extends NtNavItemInputBase {
  readonly kind?: 'action';
  readonly action: string;
  /** Passed to the handler. Primitive values only. */
  readonly payload?: string | number | boolean;
  readonly danger?: boolean;
}

/** A parent with a nested submenu. */
export interface NtNavGroupInput extends NtNavItemInputBase {
  readonly kind?: 'group';
  readonly children: readonly NtNavItemInput[];
  /** Initial expanded state in expandable presentations. */
  readonly expanded?: boolean;
}

/** A labelled section heading over its entries. Not interactive. */
export interface NtNavSectionInput {
  readonly kind: 'section';
  readonly id: string;
  readonly label: string;
  readonly labelKey?: string;
  readonly hidden?: boolean;
  readonly visibleWhen?: NtNavVisibility;
  readonly className?: string;
  readonly children: readonly NtNavItemInput[];
}

export interface NtNavDividerInput {
  readonly kind: 'divider';
  readonly id: string;
  readonly hidden?: boolean;
  readonly visibleWhen?: NtNavVisibility;
}

export type NtNavItemInput =
  | NtNavRouteInput
  | NtNavLinkInput
  | NtNavActionInput
  | NtNavGroupInput
  | NtNavSectionInput
  | NtNavDividerInput;

/* ------------------------------------------------------------------------ *
 * Normalized nodes
 * ------------------------------------------------------------------------ */

interface NtNavNodeBase {
  readonly id: string;
  readonly hidden: boolean;
  readonly visibleWhen: NtNavVisibility | null;
  readonly classNames: readonly string[];
}

interface NtNavEntryBase extends NtNavNodeBase {
  readonly label: string;
  readonly labelKey: string | null;
  readonly description: string | null;
  readonly icon: string | null;
  readonly tooltip: string | null;
  readonly badge: NtNavBadge | null;
  readonly disabled: boolean;
}

export interface NtNavRouteNode extends NtNavEntryBase {
  readonly kind: 'route';
  readonly route: string;
  readonly exact: boolean;
  readonly activeRoutes: readonly string[];
}

export interface NtNavLinkNode extends NtNavEntryBase {
  readonly kind: 'link';
  readonly href: string;
  /** Absolute URL to another site; rendered with rel="noopener noreferrer" and an indicator. */
  readonly external: boolean;
  readonly target: NtNavLinkTarget;
}

export interface NtNavActionNode extends NtNavEntryBase {
  readonly kind: 'action';
  readonly action: string;
  readonly payload: string | number | boolean | null;
  readonly danger: boolean;
}

export interface NtNavGroupNode extends NtNavEntryBase {
  readonly kind: 'group';
  readonly expanded: boolean;
  readonly children: readonly NtNavNode[];
}

export interface NtNavSectionNode extends NtNavNodeBase {
  readonly kind: 'section';
  readonly label: string;
  readonly labelKey: string | null;
  readonly children: readonly NtNavNode[];
}

export interface NtNavDividerNode extends NtNavNodeBase {
  readonly kind: 'divider';
}

export type NtNavNode =
  | NtNavRouteNode
  | NtNavLinkNode
  | NtNavActionNode
  | NtNavGroupNode
  | NtNavSectionNode
  | NtNavDividerNode;

export type NtNavEntryNode = NtNavRouteNode | NtNavLinkNode | NtNavActionNode | NtNavGroupNode;
export type NtNavContainerNode = NtNavGroupNode | NtNavSectionNode;

/* ------------------------------------------------------------------------ *
 * Views (what renderers consume)
 * ------------------------------------------------------------------------ */

/** A visible node with resolved label and state. Hidden nodes never reach a view. */
export type NtNavView = NtNavNode extends infer Node
  ? Node extends NtNavNode
    ? Omit<Node, 'children'> & {
        /** Label after translation. */
        readonly text: string;
        readonly depth: number;
        /** The current route matches this item. */
        readonly active: boolean;
        /** Active items: length of the matching path, so regions can agree on one current item. */
        readonly matchLength?: number;
        /** This item contains the active item (parent highlighting). */
        readonly inActiveTrail: boolean;
        /** Groups: expanded now. Others: false. */
        readonly open: boolean;
        readonly children: readonly NtNavView[];
      }
    : never
  : never;

export type NtNavRegionMode = 'default' | 'append' | 'prepend' | 'replace' | 'none';

export interface NtNavRegionConfig {
  /** Standard Neetechs menus for this region (supplied by the shell or platform). */
  readonly defaults?: readonly NtNavItemInput[];
  /** How `menus` combine with `defaults`. Default 'default'. */
  readonly menuMode?: NtNavRegionMode;
  /** Application menus. */
  readonly menus?: readonly NtNavItemInput[];
  /** Overrides the engine's maximum nesting depth for this region. */
  readonly maxDepth?: number;
}

export interface NtNavRegionView {
  readonly region: string;
  readonly mode: NtNavRegionMode;
  readonly items: readonly NtNavView[];
  /** Id of the active entry, or null. */
  readonly activeId: string | null;
  /** Root-to-active path (for breadcrumbs). Empty when nothing is active. */
  readonly trail: readonly NtNavView[];
}

export interface NtNavContext {
  readonly authenticated: boolean;
  readonly permissions: readonly string[];
  readonly roles: readonly string[];
  readonly flags: readonly string[];
}

export type NtNavIssueCode =
  | 'invalid-item'
  | 'invalid-id'
  | 'duplicate-id'
  | 'missing-label'
  | 'invalid-kind'
  | 'conflicting-destination'
  | 'invalid-route'
  | 'invalid-href'
  | 'invalid-action'
  | 'invalid-badge'
  | 'invalid-icon'
  | 'invalid-class'
  | 'invalid-visibility'
  | 'circular-reference'
  | 'max-depth'
  | 'too-many-items'
  | 'empty-group'
  | 'unknown-region'
  | 'unknown-item'
  | 'unknown-action'
  | 'unknown-condition'
  | 'invalid-update';

export interface NtNavIssue {
  readonly code: NtNavIssueCode;
  readonly severity: 'error' | 'warning';
  /** Region and path, for example "sidebar.menus[2].children[0]". */
  readonly path: string;
  readonly message: string;
}

/** Patch for runtime updates. Destinations and children change through add/remove. */
export interface NtNavItemPatch {
  readonly label?: string;
  readonly labelKey?: string | null;
  readonly description?: string | null;
  readonly icon?: string | null;
  readonly tooltip?: string | null;
  readonly badge?: NtNavBadge | null;
  readonly disabled?: boolean;
  readonly hidden?: boolean;
  readonly visibleWhen?: NtNavVisibility | null;
}

export interface NtNavActivation {
  readonly region: string;
  readonly id: string;
  readonly action: string;
  readonly payload: string | number | boolean | null;
  /** The triggering DOM event, when there is one. */
  readonly event?: Event;
}

export type NtNavActionHandler = (activation: NtNavActivation) => void;
export type NtNavCondition = (context: NtNavContext) => boolean;

export interface NtNavNavigateEvent {
  readonly region: string;
  readonly id: string;
  readonly route: string;
}

/** Routing adapter supplied by a framework integration (Angular Router, for example). */
export interface NtNavRouter {
  /** Navigate within the application. Return false to let the browser follow the link. */
  navigate(route: string): boolean | Promise<boolean>;
}
