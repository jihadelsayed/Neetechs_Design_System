import type { NtNavNode } from './types.js';
import { ntNormalizeNavPath } from './url.js';

export interface NtNavMatch {
  /** Id of the best-matching route entry. */
  readonly id: string;
  /** Ids from the root to the match, the match included. */
  readonly trail: readonly string[];
  /** Length of the matching path: the more specific match has the longer one. */
  readonly length: number;
}

/**
 * True when `path` is `route` or lies under it on a segment boundary:
 * "/projects" matches "/projects" and "/projects/42", never "/projects-old".
 */
export function ntNavRouteMatches(route: string, path: string, exact = false): boolean {
  const target = ntNormalizeNavPath(route);
  const current = ntNormalizeNavPath(path);
  if (target === current) return true;
  if (exact) return false;
  return target === '/' ? false : current.startsWith(`${target}/`);
}

/**
 * Finds the active entry for `path`: the route (or activeRoutes alias)
 * with the longest matching path wins; on a tie the first in document
 * order wins. Query strings and fragments are ignored. Disabled entries
 * can still be active (they mark where the user is).
 */
export function ntMatchNavigation(items: readonly NtNavNode[], path: string | null): NtNavMatch | null {
  if (path === null) return null;
  let best: NtNavMatch | null = null;
  let bestLength = -1;

  const visit = (nodes: readonly NtNavNode[], trail: readonly string[]): void => {
    for (const node of nodes) {
      const here = [...trail, node.id];
      if (node.kind === 'route') {
        for (const candidate of [node.route, ...node.activeRoutes]) {
          if (!ntNavRouteMatches(candidate, path, node.exact && candidate === node.route)) continue;
          const length = ntNormalizeNavPath(candidate).length;
          if (length > bestLength) {
            best = { id: node.id, trail: here, length };
            bestLength = length;
          }
        }
      } else if (node.kind === 'group' || node.kind === 'section') {
        visit(node.children, here);
      }
    }
  };

  visit(items, []);
  return best;
}
