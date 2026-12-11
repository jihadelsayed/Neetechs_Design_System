import type { NtNavCondition, NtNavContext, NtNavVisibility } from './types.js';

export const NT_NAV_GUEST_CONTEXT: NtNavContext = { authenticated: false, permissions: [], roles: [], flags: [] };

/**
 * Evaluates a visibility rule against the current context. UI only: hiding
 * an entry is not authorization. Unknown conditions evaluate to false
 * (fail closed) and are reported by `onUnknownCondition`.
 */
export function ntIsNavVisible(
  rule: NtNavVisibility | null,
  context: NtNavContext,
  conditions: ReadonlyMap<string, NtNavCondition>,
  onUnknownCondition?: (name: string) => void,
): boolean {
  if (!rule) return true;
  if (rule.authenticated !== undefined && rule.authenticated !== context.authenticated) return false;
  const permissions = new Set(context.permissions);
  if (rule.permissions && !rule.permissions.every((name) => permissions.has(name))) return false;
  if (rule.anyPermissions && !rule.anyPermissions.some((name) => permissions.has(name))) return false;
  if (rule.roles && !rule.roles.some((name) => context.roles.includes(name))) return false;
  if (rule.flags && !rule.flags.every((name) => context.flags.includes(name))) return false;
  for (const name of rule.conditions ?? []) {
    const condition = conditions.get(name);
    if (!condition) {
      onUnknownCondition?.(name);
      return false;
    }
    try {
      if (condition(context) !== true) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/** Normalizes a partial context; non-string entries are dropped. */
export function ntNavContext(input: Partial<NtNavContext> = {}, base: NtNavContext = NT_NAV_GUEST_CONTEXT): NtNavContext {
  const list = (value: unknown, fallback: readonly string[]) =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : fallback;
  return {
    authenticated: typeof input.authenticated === 'boolean' ? input.authenticated : base.authenticated,
    permissions: list(input.permissions, base.permissions),
    roles: list(input.roles, base.roles),
    flags: list(input.flags, base.flags),
  };
}
