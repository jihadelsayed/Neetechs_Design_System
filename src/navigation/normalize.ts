import type { NtNavIssue, NtNavItemInput, NtNavNode } from './types.js';
import { ntCheckNavHref, ntIsValidNavRoute } from './url.js';
import {
  NT_NAV_ACTION_PATTERN,
  NT_NAV_ID_PATTERN,
  ntNavBadge,
  ntNavClassNames,
  ntNavIcon,
  ntNavIssue,
  ntNavOptionalText,
  ntNavText,
  ntNavVisibility,
} from './validation.js';

export const NT_NAV_DEFAULT_MAX_DEPTH = 4;
export const NT_NAV_MAX_ITEMS = 500;

export interface NtNavNormalizeOptions {
  /** Path prefix for issues. Default "items". */
  readonly path?: string;
  /** Levels of nesting allowed (1 = no submenus). Default 4. */
  readonly maxDepth?: number;
  /** Ids already used elsewhere (for example in another layer of the region). */
  readonly reservedIds?: ReadonlySet<string>;
  /** Depth of the first level, when normalizing items for insertion under a parent. Default 1. */
  readonly startDepth?: number;
}

export interface NtNavNormalizeResult {
  readonly items: readonly NtNavNode[];
  readonly issues: readonly NtNavIssue[];
  readonly ids: ReadonlySet<string>;
}

type Kind = NtNavNode['kind'];

const DESTINATION_KEY: Record<Kind, string | null> = {
  route: 'route',
  link: 'href',
  action: 'action',
  group: 'children',
  section: 'children',
  divider: null,
};

function inferKind(input: Record<string, unknown>): Kind | null {
  const declared = input.kind;
  const present = ['route', 'href', 'action', 'children'].filter((key) => input[key] !== undefined);
  if (declared !== undefined) {
    if (typeof declared !== 'string' || !Object.prototype.hasOwnProperty.call(DESTINATION_KEY, declared)) return null;
    const expected = DESTINATION_KEY[declared as Kind];
    const consistent = expected === null ? present.length === 0 : present.length === 1 && present[0] === expected;
    return consistent ? (declared as Kind) : ('conflict' as Kind);
  }
  if (present.length !== 1) return present.length === 0 ? null : ('conflict' as Kind);
  return ({ route: 'route', href: 'link', action: 'action', children: 'group' } as const)[present[0] as 'route'];
}

/**
 * Turns navigation input into strict nodes. Invalid entries are dropped
 * (with an issue), never repaired into something the author did not write.
 * Detects duplicate ids, circular references (an object nested in itself),
 * excessive depth and oversized trees.
 */
export function ntNormalizeNavigation(input: unknown, options: NtNavNormalizeOptions = {}): NtNavNormalizeResult {
  const issues: NtNavIssue[] = [];
  const ids = new Set<string>();
  const reserved = options.reservedIds ?? new Set<string>();
  const maxDepth = Number.isInteger(options.maxDepth) && (options.maxDepth as number) > 0 ? (options.maxDepth as number) : NT_NAV_DEFAULT_MAX_DEPTH;
  const ancestors = new Set<object>();
  let count = 0;

  const list = (value: unknown, path: string, depth: number): NtNavNode[] => {
    if (!Array.isArray(value)) {
      issues.push(ntNavIssue('invalid-item', path, 'Expected an array of navigation items.'));
      return [];
    }
    const nodes: NtNavNode[] = [];
    value.forEach((item, index) => {
      const node = one(item, `${path}[${index}]`, depth);
      if (node) nodes.push(node);
    });
    return nodes;
  };

  const one = (value: unknown, path: string, depth: number): NtNavNode | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      issues.push(ntNavIssue('invalid-item', path, 'A navigation item must be an object.'));
      return null;
    }
    if (ancestors.has(value)) {
      issues.push(ntNavIssue('circular-reference', path, 'This item contains itself; the repeated reference was dropped.'));
      return null;
    }
    if (count >= NT_NAV_MAX_ITEMS) {
      if (count === NT_NAV_MAX_ITEMS) issues.push(ntNavIssue('too-many-items', path, `Navigation is limited to ${NT_NAV_MAX_ITEMS} items; the rest were dropped.`));
      count += 1;
      return null;
    }
    const input = value as Record<string, unknown>;
    const id = input.id;
    if (typeof id !== 'string' || !NT_NAV_ID_PATTERN.test(id)) {
      issues.push(ntNavIssue('invalid-id', `${path}.id`, 'Ids start with a letter and use letters, digits, ".", ":", "_" or "-" (64 characters at most).'));
      return null;
    }
    if (ids.has(id) || reserved.has(id)) {
      issues.push(ntNavIssue('duplicate-id', path, `The id "${id}" is already used in this region; this item was dropped.`));
      return null;
    }
    const kind = inferKind(input);
    if (kind === ('conflict' as Kind)) {
      issues.push(ntNavIssue('conflicting-destination', path, `"${id}" combines route, href, action or children; use exactly one.`));
      return null;
    }
    if (kind === null) {
      issues.push(ntNavIssue('invalid-kind', path, `"${id}" needs one of route, href, action or children, or kind "section" or "divider".`));
      return null;
    }
    ids.add(id);
    count += 1;

    const hidden = input.hidden === true;
    const visibleWhen = ntNavVisibility(input.visibleWhen, path, issues);
    if (kind === 'divider') return { kind, id, hidden, visibleWhen, classNames: [] };

    const classNames = ntNavClassNames(input.className, path, issues);
    const label = ntNavText(input.label);
    if (label === null) {
      issues.push(ntNavIssue('missing-label', `${path}.label`, `"${id}" needs a label (also used when a translation is missing).`));
      ids.delete(id);
      return null;
    }
    const labelKey = ntNavOptionalText(input.labelKey, path, 'labelKey', issues);

    if (kind === 'section' || kind === 'group') {
      if (depth >= maxDepth) {
        issues.push(ntNavIssue('max-depth', path, `"${id}" exceeds the maximum nesting depth of ${maxDepth}; its children were dropped.`));
        ids.delete(id);
        return null;
      }
      ancestors.add(value);
      const children = list(input.children, `${path}.children`, depth + 1);
      ancestors.delete(value);
      if (kind === 'section') return { kind, id, hidden, visibleWhen, classNames, label, labelKey, children };
      if (children.length === 0) issues.push(ntNavIssue('empty-group', path, `"${id}" has no valid children and will not render.`, 'warning'));
      return { kind, id, hidden, visibleWhen, classNames, ...entry(input, path, label, labelKey), expanded: input.expanded === true, children };
    }

    const base = { id, hidden, visibleWhen, classNames, ...entry(input, path, label, labelKey) };
    if (kind === 'route') {
      if (!ntIsValidNavRoute(input.route)) {
        issues.push(ntNavIssue('invalid-route', `${path}.route`, `"${id}" route must be an application path starting with a single "/".`));
        ids.delete(id);
        return null;
      }
      const activeRoutes = Array.isArray(input.activeRoutes) ? input.activeRoutes.filter(ntIsValidNavRoute) : [];
      return { kind, ...base, route: input.route, exact: input.exact === true, activeRoutes };
    }
    if (kind === 'link') {
      const checked = ntCheckNavHref(input.href);
      if (!checked) {
        issues.push(ntNavIssue('invalid-href', `${path}.href`, `"${id}" href must be an http(s), mailto or tel URL or a relative path.`));
        ids.delete(id);
        return null;
      }
      const target = input.target === '_blank' ? '_blank' : '_self';
      return { kind, ...base, href: checked.href, external: checked.external, target };
    }
    if (typeof input.action !== 'string' || !NT_NAV_ACTION_PATTERN.test(input.action)) {
      issues.push(ntNavIssue('invalid-action', `${path}.action`, `"${id}" action must be the name of a registered action.`));
      ids.delete(id);
      return null;
    }
    const payload = ['string', 'number', 'boolean'].includes(typeof input.payload) ? (input.payload as string | number | boolean) : null;
    return { kind: 'action', ...base, action: input.action, payload, danger: input.danger === true };
  };

  const entry = (input: Record<string, unknown>, path: string, label: string, labelKey: string | null) => ({
    label,
    labelKey,
    description: ntNavOptionalText(input.description, path, 'description', issues),
    icon: ntNavIcon(input.icon, path, issues),
    tooltip: ntNavOptionalText(input.tooltip, path, 'tooltip', issues),
    badge: ntNavBadge(input.badge, path, issues),
    disabled: input.disabled === true,
  });

  const items = input === undefined ? [] : list(input as readonly NtNavItemInput[], options.path ?? 'items', options.startDepth ?? 1);
  return { items, issues, ids };
}

/** Validation only: the issues ntNormalizeNavigation would report. */
export function ntValidateNavigation(input: unknown, options: NtNavNormalizeOptions = {}): readonly NtNavIssue[] {
  return ntNormalizeNavigation(input, options).issues;
}
