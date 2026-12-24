import { ntComposeNavigation } from './compose.js';
import { ntMatchNavigation } from './matching.js';
import { NT_NAV_DEFAULT_MAX_DEPTH, ntNormalizeNavigation } from './normalize.js';
import { ntCreateNavRegistry, type NtNavRegistry } from './registry.js';
import { ntCreateNavIconRegistry, type NtNavIconRegistry } from './icons.js';
import type {
  NtNavActionHandler,
  NtNavActivation,
  NtNavCondition,
  NtNavContext,
  NtNavIssue,
  NtNavItemInput,
  NtNavItemPatch,
  NtNavNavigateEvent,
  NtNavNode,
  NtNavRegionConfig,
  NtNavRegionMode,
  NtNavRegionView,
  NtNavRouter,
  NtNavView,
} from './types.js';
import { ntIsNavVisible, ntNavContext, NT_NAV_GUEST_CONTEXT } from './visibility.js';
import { ntNavBadge, ntNavIcon, ntNavIssue, ntNavOptionalText, ntNavText, ntNavVisibility } from './validation.js';

export interface NtNavigationConfig {
  /** Regions by name, for example header, sidebar, footer, mobile. */
  readonly regions?: Readonly<Record<string, NtNavRegionConfig>>;
  /** Default 4 levels. */
  readonly maxDepth?: number;
  readonly context?: Partial<NtNavContext>;
  /** Current application path; null when unknown (nothing is active). */
  readonly currentPath?: string | null;
}

export interface NtNavigationOptions {
  /** Action callbacks by name. More can be registered later. */
  readonly actions?: Readonly<Record<string, NtNavActionHandler>>;
  /** Visibility conditions by name. */
  readonly conditions?: Readonly<Record<string, NtNavCondition>>;
  /** Extra icons (SVG shape markup) by name. */
  readonly icons?: Readonly<Record<string, string>>;
  /** Resolves labelKey to text. Return null or undefined to use the label. */
  readonly translate?: (key: string) => string | null | undefined;
  /** Framework routing adapter. Without one, route entries are ordinary links. */
  readonly router?: NtNavRouter | null;
}

export type NtNavActivationResult = 'navigated' | 'action' | 'toggled' | 'link' | 'ignored';

export interface NtNavInsertOptions {
  /** Group or section to insert into. Omit for the top level. */
  readonly parentId?: string;
  /** Insert before this sibling id. */
  readonly before?: string;
  /** Insert after this sibling id. */
  readonly after?: string;
}

export interface NtNavEvents {
  navigate: NtNavNavigateEvent;
  action: NtNavActivation;
  expand: { readonly region: string; readonly id: string; readonly expanded: boolean };
  change: { readonly region: string; readonly view: NtNavRegionView };
  issue: NtNavIssue;
}

export interface NtNavigationEngine {
  readonly icons: NtNavIconRegistry;
  readonly actions: NtNavRegistry<NtNavActionHandler>;
  readonly conditions: NtNavRegistry<NtNavCondition>;
  /** Region names in configuration order. */
  regions(): readonly string[];
  /** Resolved, visible navigation for a region (an empty view for unknown regions). */
  region(name: string): NtNavRegionView;
  /** The configuration a region was created or last set with, or null for an unknown region. */
  regionConfig(name: string): NtNavRegionConfig | null;
  /** Replaces a region's configuration (defaults, mode, menus). Runtime additions, removals and patches stay. */
  setRegion(name: string, config: NtNavRegionConfig): readonly NtNavIssue[];
  addItem(region: string, item: NtNavItemInput, options?: NtNavInsertOptions): readonly NtNavIssue[];
  removeItem(region: string, id: string): boolean;
  updateItem(region: string, id: string, patch: NtNavItemPatch): readonly NtNavIssue[];
  setBadge(region: string, id: string, badge: NtNavItemPatch['badge']): readonly NtNavIssue[];
  setDisabled(region: string, id: string, disabled: boolean): readonly NtNavIssue[];
  setHidden(region: string, id: string, hidden: boolean): readonly NtNavIssue[];
  setExpanded(region: string, id: string, expanded: boolean): void;
  toggle(region: string, id: string): void;
  setRoute(path: string | null): void;
  setContext(context: Partial<NtNavContext>): void;
  getContext(): NtNavContext;
  setTranslator(translate: ((key: string) => string | null | undefined) | null): void;
  setRouter(router: NtNavRouter | null): void;
  /**
   * Activates an entry: runs its registered action, asks the router to
   * navigate, or toggles a group. Disabled or invisible entries are ignored.
   */
  activate(region: string, id: string, event?: Event): NtNavActivationResult;
  /** Finds a visible entry's view by id. */
  find(region: string, id: string): NtNavView | null;
  /** All configuration and runtime issues so far. */
  getIssues(): readonly NtNavIssue[];
  /** Listens to one region's view; called only when it changes. Returns an unsubscribe function. */
  subscribe(region: string, listener: (view: NtNavRegionView) => void): () => void;
  on<K extends keyof NtNavEvents>(event: K, listener: (payload: NtNavEvents[K]) => void): () => void;
  destroy(): void;
}

interface Addition {
  readonly node: NtNavNode;
  readonly options: NtNavInsertOptions;
}

interface RegionState {
  config: NtNavRegionConfig;
  mode: NtNavRegionMode;
  base: readonly NtNavNode[];
  additions: Addition[];
  removals: Set<string>;
  patches: Map<string, NtNavItemPatch>;
  expanded: Map<string, boolean>;
  view: NtNavRegionView;
  key: string;
}

const EMPTY = (region: string): NtNavRegionView => ({ region, mode: 'none', items: [], activeId: null, trail: [] });

/** Creates an independent navigation engine. No state is shared between engines. */
export function ntCreateNavigation(config: NtNavigationConfig = {}, options: NtNavigationOptions = {}): NtNavigationEngine {
  const maxDepth = config.maxDepth ?? NT_NAV_DEFAULT_MAX_DEPTH;
  const regions = new Map<string, RegionState>();
  const issues: NtNavIssue[] = [];
  const listeners = new Map<string, Set<(view: NtNavRegionView) => void>>();
  const eventListeners = new Map<keyof NtNavEvents, Set<(payload: never) => void>>();
  const actions = ntCreateNavRegistry<NtNavActionHandler>('action', options.actions ?? {});
  const conditions = ntCreateNavRegistry<NtNavCondition>('condition', options.conditions ?? {});
  const icons = ntCreateNavIconRegistry(options.icons ?? {});
  let context = ntNavContext(config.context ?? {}, NT_NAV_GUEST_CONTEXT);
  let currentPath = config.currentPath ?? null;
  let translate = options.translate ?? null;
  let router = options.router ?? null;
  let destroyed = false;
  const unknownConditions = new Set<string>();

  const emit = <K extends keyof NtNavEvents>(event: K, payload: NtNavEvents[K]): void => {
    for (const listener of eventListeners.get(event) ?? []) {
      try {
        (listener as (value: NtNavEvents[K]) => void)(payload);
      } catch {
        /* A failing listener must not break navigation. */
      }
    }
  };
  const report = (found: readonly NtNavIssue[]): readonly NtNavIssue[] => {
    for (const item of found) {
      issues.push(item);
      emit('issue', item);
    }
    return found;
  };

  /* ---------------------------- effective tree ---------------------------- */

  const patchNode = (node: NtNavNode, patch: NtNavItemPatch | undefined): NtNavNode => {
    if (!patch) return node;
    const common = {
      ...(patch.hidden !== undefined ? { hidden: patch.hidden } : {}),
      ...(patch.visibleWhen !== undefined ? { visibleWhen: patch.visibleWhen } : {}),
    };
    if (node.kind === 'divider') return { ...node, ...common };
    if (node.kind === 'section') {
      return {
        ...node,
        ...common,
        ...(patch.label !== undefined ? { label: patch.label } : {}),
        ...(patch.labelKey !== undefined ? { labelKey: patch.labelKey } : {}),
      };
    }
    return {
      ...node,
      ...common,
      ...(patch.label !== undefined ? { label: patch.label } : {}),
      ...(patch.labelKey !== undefined ? { labelKey: patch.labelKey } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.icon !== undefined ? { icon: patch.icon } : {}),
      ...(patch.tooltip !== undefined ? { tooltip: patch.tooltip } : {}),
      ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
      ...(patch.disabled !== undefined ? { disabled: patch.disabled } : {}),
    };
  };

  const insert = (list: NtNavNode[], addition: Addition): boolean => {
    const { before, after } = addition.options;
    const anchor = before ?? after;
    if (anchor === undefined) {
      list.push(addition.node);
      return true;
    }
    const index = list.findIndex((node) => node.id === anchor);
    if (index === -1) return false;
    list.splice(before !== undefined ? index : index + 1, 0, addition.node);
    return true;
  };

  const effective = (state: RegionState): readonly NtNavNode[] => {
    const root = [...state.base];
    const pending = [...state.additions];
    // Additions may target parents added earlier; apply in order.
    const placeInto = (nodes: NtNavNode[], addition: Addition): NtNavNode[] | null => {
      const parentId = addition.options.parentId;
      if (parentId === undefined) return insert(nodes, addition) ? nodes : null;
      let placed = false;
      const walk = (list: readonly NtNavNode[]): NtNavNode[] =>
        list.map((node) => {
          if (placed || (node.kind !== 'group' && node.kind !== 'section')) return node;
          if (node.id === parentId) {
            const children = [...node.children];
            placed = insert(children, addition);
            return { ...node, children };
          }
          return { ...node, children: walk(node.children) };
        });
      const result = walk(nodes);
      return placed ? result : null;
    };
    let tree: NtNavNode[] = root;
    for (const addition of pending) tree = placeInto(tree, addition) ?? tree;
    const apply = (list: readonly NtNavNode[]): NtNavNode[] =>
      list
        .filter((node) => !state.removals.has(node.id))
        .map((node) => {
          const patched = patchNode(node, state.patches.get(node.id));
          return patched.kind === 'group' || patched.kind === 'section' ? { ...patched, children: apply(patched.children) } : patched;
        });
    return apply(tree);
  };

  const ids = (nodes: readonly NtNavNode[], into = new Set<string>()): Set<string> => {
    for (const node of nodes) {
      into.add(node.id);
      if (node.kind === 'group' || node.kind === 'section') ids(node.children, into);
    }
    return into;
  };

  const depthOf = (nodes: readonly NtNavNode[], id: string, depth = 1): number | null => {
    for (const node of nodes) {
      if (node.id === id) return depth;
      if (node.kind === 'group' || node.kind === 'section') {
        const found = depthOf(node.children, id, depth + 1);
        if (found !== null) return found;
      }
    }
    return null;
  };

  const findNode = (nodes: readonly NtNavNode[], id: string): NtNavNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.kind === 'group' || node.kind === 'section') {
        const found = findNode(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  /* ------------------------------- resolution ------------------------------ */

  const visibleTree = (nodes: readonly NtNavNode[]): NtNavNode[] => {
    const result: NtNavNode[] = [];
    for (const node of nodes) {
      if (node.hidden) continue;
      const visible = ntIsNavVisible(node.visibleWhen, context, conditions.entries, (name) => {
        const key = `${node.id}|${name}`;
        if (unknownConditions.has(key)) return;
        unknownConditions.add(key);
        report([ntNavIssue('unknown-condition', node.id, `Condition "${name}" is not registered; "${node.id}" stays hidden.`, 'warning')]);
      });
      if (!visible) continue;
      if (node.kind === 'group' || node.kind === 'section') {
        const children = tidyDividers(visibleTree(node.children));
        if (children.every((child) => child.kind === 'divider')) continue;
        result.push({ ...node, children });
      } else result.push(node);
    }
    return tidyDividers(result);
  };

  const tidyDividers = (nodes: NtNavNode[]): NtNavNode[] =>
    nodes.filter((node, index) => {
      if (node.kind !== 'divider') return true;
      const previous = nodes[index - 1];
      const hasEntryAfter = nodes.slice(index + 1).some((next) => next.kind !== 'divider');
      return previous !== undefined && previous.kind !== 'divider' && hasEntryAfter;
    });

  const textOf = (label: string, key: string | null): string => {
    if (!key || !translate) return label;
    try {
      const value = translate(key);
      return typeof value === 'string' && value.trim() !== '' ? value : label;
    } catch {
      return label;
    }
  };

  const resolve = (name: string, state: RegionState): NtNavRegionView => {
    const visible = visibleTree(effective(state));
    const match = ntMatchNavigation(visible, currentPath);
    const trailIds = new Set(match?.trail ?? []);
    const trail: NtNavView[] = [];
    const build = (nodes: readonly NtNavNode[], depth: number): NtNavView[] =>
      nodes.map((node) => {
        const active = match?.id === node.id;
        const inActiveTrail = !active && trailIds.has(node.id);
        if (node.kind === 'divider') {
          return { ...node, text: '', depth, active: false, inActiveTrail: false, open: false, children: [] } as NtNavView;
        }
        const children = node.kind === 'group' || node.kind === 'section' ? build(node.children, depth + 1) : [];
        const open = node.kind === 'group' ? state.expanded.get(node.id) ?? (node.expanded || inActiveTrail) : false;
        const view = { ...node, text: textOf(node.label, node.labelKey), depth, active, ...(active && match ? { matchLength: match.length } : {}), inActiveTrail, open, children } as NtNavView;
        return view;
      });
    const items = build(visible, 1);
    if (match) {
      const collect = (nodes: readonly NtNavView[]): void => {
        for (const node of nodes) {
          if (!trailIds.has(node.id)) continue;
          trail.push(node);
          collect(node.children);
        }
      };
      collect(items);
    }
    return { region: name, mode: state.mode, items, activeId: match?.id ?? null, trail };
  };

  const refresh = (only?: string): void => {
    if (destroyed) return;
    for (const [name, state] of regions) {
      if (only !== undefined && only !== name) continue;
      const view = resolve(name, state);
      const key = JSON.stringify(view);
      if (key === state.key) continue;
      state.view = view;
      state.key = key;
      for (const listener of listeners.get(name) ?? []) listener(view);
      emit('change', { region: name, view });
    }
  };

  /* -------------------------------- regions -------------------------------- */

  const compose = (name: string, regionConfig: NtNavRegionConfig, state?: RegionState): RegionState => {
    const composition = ntComposeNavigation(name, regionConfig, maxDepth);
    report(composition.issues);
    const next: RegionState = state ?? {
      config: regionConfig,
      mode: composition.mode,
      base: [],
      additions: [],
      removals: new Set(),
      patches: new Map(),
      expanded: new Map(),
      view: EMPTY(name),
      key: '',
    };
    next.config = regionConfig;
    next.mode = composition.mode;
    next.base = composition.items;
    return next;
  };

  for (const [name, regionConfig] of Object.entries(config.regions ?? {})) regions.set(name, compose(name, regionConfig));
  refresh();

  const stateOf = (region: string): RegionState | null => {
    const state = regions.get(region);
    if (!state) report([ntNavIssue('unknown-region', region, `Unknown navigation region "${region}".`, 'warning')]);
    return state ?? null;
  };

  /* --------------------------------- updates ------------------------------- */

  const validatePatch = (path: string, patch: NtNavItemPatch): { patch: NtNavItemPatch; issues: NtNavIssue[] } => {
    const found: NtNavIssue[] = [];
    const result: Record<string, unknown> = {};
    if (patch.label !== undefined) {
      const label = ntNavText(patch.label);
      if (label === null) found.push(ntNavIssue('invalid-update', `${path}.label`, 'A label must be non-empty text.'));
      else result.label = label;
    }
    if (patch.labelKey !== undefined) result.labelKey = ntNavOptionalText(patch.labelKey, path, 'labelKey', found);
    if (patch.description !== undefined) result.description = ntNavOptionalText(patch.description, path, 'description', found);
    if (patch.tooltip !== undefined) result.tooltip = ntNavOptionalText(patch.tooltip, path, 'tooltip', found);
    if (patch.icon !== undefined) result.icon = ntNavIcon(patch.icon, path, found);
    if (patch.badge !== undefined) result.badge = ntNavBadge(patch.badge, path, found);
    if (patch.visibleWhen !== undefined) result.visibleWhen = ntNavVisibility(patch.visibleWhen, path, found);
    if (patch.disabled !== undefined) result.disabled = patch.disabled === true;
    if (patch.hidden !== undefined) result.hidden = patch.hidden === true;
    return { patch: result as NtNavItemPatch, issues: found };
  };

  const updateItem = (region: string, id: string, patch: NtNavItemPatch): readonly NtNavIssue[] => {
    const state = stateOf(region);
    if (!state) return [ntNavIssue('unknown-region', region, `Unknown navigation region "${region}".`)];
    if (!findNode(effective(state), id)) {
      return report([ntNavIssue('unknown-item', `${region}.${id}`, `No item "${id}" in region "${region}".`, 'warning')]);
    }
    const checked = validatePatch(`${region}.${id}`, patch);
    report(checked.issues);
    state.patches.set(id, { ...state.patches.get(id), ...checked.patch });
    refresh(region);
    return checked.issues;
  };

  const activate = (region: string, id: string, event?: Event): NtNavActivationResult => {
    const view = engine.find(region, id);
    if (!view || view.kind === 'divider' || view.kind === 'section' || view.disabled) return 'ignored';
    if (view.kind === 'group') {
      engine.toggle(region, id);
      return 'toggled';
    }
    if (view.kind === 'link') return 'link';
    if (view.kind === 'action') {
      const handler = actions.get(view.action);
      if (!handler) {
        report([ntNavIssue('unknown-action', `${region}.${id}`, `Action "${view.action}" is not registered.`, 'warning')]);
        return 'ignored';
      }
      const activation: NtNavActivation = { region, id, action: view.action, payload: view.payload, ...(event ? { event } : {}) };
      handler(activation);
      emit('action', activation);
      return 'action';
    }
    emit('navigate', { region, id, route: view.route });
    if (!router) return 'link';
    const outcome = router.navigate(view.route);
    if (outcome instanceof Promise) {
      outcome.then((ok) => ok && engine.setRoute(view.route)).catch(() => undefined);
      return 'navigated';
    }
    if (outcome) {
      engine.setRoute(view.route);
      return 'navigated';
    }
    return 'link';
  };

  const engine: NtNavigationEngine = {
    icons,
    actions,
    conditions,
    regions: () => [...regions.keys()],
    region: (name) => regions.get(name)?.view ?? EMPTY(name),
    regionConfig: (name) => regions.get(name)?.config ?? null,
    setRegion(name, regionConfig) {
      const before = issues.length;
      regions.set(name, compose(name, regionConfig, regions.get(name)));
      refresh(name);
      return issues.slice(before);
    },
    addItem(region, item, insertOptions = {}) {
      const state = stateOf(region);
      if (!state) return [ntNavIssue('unknown-region', region, `Unknown navigation region "${region}".`)];
      const tree = effective(state);
      const parentDepth = insertOptions.parentId !== undefined ? depthOf(tree, insertOptions.parentId) : 0;
      const parent = insertOptions.parentId !== undefined ? findNode(tree, insertOptions.parentId) : null;
      if (insertOptions.parentId !== undefined && (!parent || (parent.kind !== 'group' && parent.kind !== 'section'))) {
        return report([ntNavIssue('unknown-item', `${region}.${insertOptions.parentId}`, `No group or section "${insertOptions.parentId}" to add into.`)]);
      }
      const normalized = ntNormalizeNavigation([item], {
        path: `${region}.added`,
        maxDepth: state.config.maxDepth ?? maxDepth,
        reservedIds: ids(tree),
        startDepth: (parentDepth ?? 0) + 1,
      });
      report(normalized.issues);
      const node = normalized.items[0];
      if (!node) return normalized.issues;
      state.removals.delete(node.id);
      state.additions.push({ node, options: insertOptions });
      refresh(region);
      return normalized.issues;
    },
    removeItem(region, id) {
      const state = stateOf(region);
      if (!state || !findNode(effective(state), id)) return false;
      state.removals.add(id);
      state.additions = state.additions.filter((addition) => addition.node.id !== id);
      refresh(region);
      return true;
    },
    updateItem,
    setBadge: (region, id, badge) => updateItem(region, id, { badge: badge ?? null }),
    setDisabled: (region, id, disabled) => updateItem(region, id, { disabled }),
    setHidden: (region, id, hidden) => updateItem(region, id, { hidden }),
    setExpanded(region, id, expanded) {
      const state = stateOf(region);
      const view = engine.find(region, id);
      if (!state || !view || view.kind !== 'group' || view.open === expanded) return;
      state.expanded.set(id, expanded);
      refresh(region);
      emit('expand', { region, id, expanded });
    },
    toggle(region, id) {
      const view = engine.find(region, id);
      if (view && view.kind === 'group') engine.setExpanded(region, id, !view.open);
    },
    setRoute(path) {
      if (path === currentPath) return;
      currentPath = path;
      refresh();
    },
    setContext(next) {
      context = ntNavContext(next, context);
      refresh();
    },
    getContext: () => context,
    setTranslator(next) {
      translate = next;
      refresh();
    },
    setRouter(next) {
      router = next;
    },
    activate,
    find(region, id) {
      const search = (nodes: readonly NtNavView[]): NtNavView | null => {
        for (const node of nodes) {
          if (node.id === id) return node;
          const found = search(node.children);
          if (found) return found;
        }
        return null;
      };
      return search(engine.region(region).items);
    },
    getIssues: () => [...issues],
    subscribe(region, listener) {
      const set = listeners.get(region) ?? new Set();
      set.add(listener);
      listeners.set(region, set);
      return () => set.delete(listener);
    },
    on(event, listener) {
      const set = eventListeners.get(event) ?? new Set();
      set.add(listener as (payload: never) => void);
      eventListeners.set(event, set);
      return () => set.delete(listener as (payload: never) => void);
    },
    destroy() {
      destroyed = true;
      listeners.clear();
      eventListeners.clear();
    },
  };
  return engine;
}
