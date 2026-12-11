import type { NtNavIssue, NtNavItemInput, NtNavNode, NtNavRegionConfig, NtNavRegionMode } from './types.js';
import { ntNormalizeNavigation } from './normalize.js';
import { ntNavIssue } from './validation.js';

export const NT_NAV_REGION_MODES: readonly NtNavRegionMode[] = ['default', 'append', 'prepend', 'replace', 'none'];

export interface NtNavComposition {
  readonly mode: NtNavRegionMode;
  readonly items: readonly NtNavNode[];
  readonly issues: readonly NtNavIssue[];
}

/**
 * The one implementation of menu composition for every region:
 *
 * - default: the standard menus only (application menus are ignored)
 * - append:  standard menus, then application menus
 * - prepend: application menus, then standard menus
 * - replace: application menus only
 * - none:    nothing
 *
 * Both layers are normalized; an application item whose id is already used
 * by a standard item is dropped with a duplicate-id issue, so composition
 * never silently overrides platform entries.
 */
export function ntComposeNavigation(region: string, config: NtNavRegionConfig = {}, maxDepth?: number): NtNavComposition {
  const issues: NtNavIssue[] = [];
  const requested = config.menuMode ?? 'default';
  const mode = NT_NAV_REGION_MODES.includes(requested) ? requested : 'default';
  if (mode !== requested) {
    issues.push(ntNavIssue('invalid-item', `${region}.menuMode`, `Unknown menu mode "${String(requested)}"; using "default".`));
  }
  if (mode === 'none') return { mode, items: [], issues };

  const depth = config.maxDepth ?? maxDepth;
  const normalize = (input: readonly NtNavItemInput[] | undefined, layer: string, reserved?: ReadonlySet<string>) =>
    ntNormalizeNavigation(input ?? [], {
      path: `${region}.${layer}`,
      ...(depth !== undefined ? { maxDepth: depth } : {}),
      ...(reserved ? { reservedIds: reserved } : {}),
    });

  if (mode === 'replace') {
    const custom = normalize(config.menus, 'menus');
    return { mode, items: custom.items, issues: [...issues, ...custom.issues] };
  }
  const defaults = normalize(config.defaults, 'defaults');
  if (mode === 'default') {
    if (config.menus && config.menus.length > 0) {
      issues.push(ntNavIssue('invalid-item', `${region}.menus`, 'Menus are ignored in "default" mode; use append, prepend or replace.', 'warning'));
    }
    return { mode, items: defaults.items, issues: [...issues, ...defaults.issues] };
  }
  const custom = normalize(config.menus, 'menus', defaults.ids);
  const items = mode === 'append' ? [...defaults.items, ...custom.items] : [...custom.items, ...defaults.items];
  return { mode, items, issues: [...issues, ...defaults.issues, ...custom.issues] };
}
