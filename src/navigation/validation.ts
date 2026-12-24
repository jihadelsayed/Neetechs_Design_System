import type { NtNavBadge, NtNavBadgeTone, NtNavIssue, NtNavIssueCode, NtNavVisibility } from './types.js';

/**
 * Field-level rules shared by normalization and runtime updates. Every
 * function reports problems into `issues` and returns a safe value or null;
 * none throws.
 */

export const NT_NAV_ID_PATTERN = /^[A-Za-z][\w.:-]{0,63}$/;
export const NT_NAV_ACTION_PATTERN = /^[A-Za-z][\w.:-]{0,63}$/;
export const NT_NAV_ICON_PATTERN = /^[a-z][a-z0-9-]{0,39}$/;
const CLASS_NAME = /^[A-Za-z_][\w-]{0,40}$/;
const NAME = /^[\w.:-]{1,80}$/;
const BADGE_TONES: readonly NtNavBadgeTone[] = ['neutral', 'primary', 'info', 'success', 'warning', 'danger', 'highlight'];
const MAX_TEXT = 200;

export function ntNavIssue(
  code: NtNavIssueCode,
  path: string,
  message: string,
  severity: 'error' | 'warning' = 'error',
): NtNavIssue {
  return { code, severity, path, message };
}

export function ntNavText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text === '' || text.length > MAX_TEXT ? null : text;
}

export function ntNavOptionalText(value: unknown, path: string, field: string, issues: NtNavIssue[]): string | null {
  if (value === undefined || value === null) return null;
  const text = ntNavText(value);
  if (text === null) issues.push(ntNavIssue('invalid-item', `${path}.${field}`, `${field} must be a non-empty string of at most ${MAX_TEXT} characters.`, 'warning'));
  return text;
}

export function ntNavIcon(value: unknown, path: string, issues: NtNavIssue[]): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && NT_NAV_ICON_PATTERN.test(value)) return value;
  issues.push(ntNavIssue('invalid-icon', `${path}.icon`, 'Icon names are lowercase letters, digits and hyphens.', 'warning'));
  return null;
}

export function ntNavBadge(value: unknown, path: string, issues: NtNavIssue[]): NtNavBadge | null {
  if (value === undefined || value === null) return null;
  const input = value as Partial<NtNavBadge>;
  const count = typeof input.value === 'number' && Number.isFinite(input.value) && input.value >= 0 ? Math.floor(input.value) : null;
  const text = typeof input.value === 'string' ? ntNavText(input.value) : null;
  if (typeof value !== 'object' || (count === null && (text === null || text.length > 12))) {
    issues.push(ntNavIssue('invalid-badge', `${path}.badge`, 'A badge needs a non-negative count or a text of at most 12 characters.', 'warning'));
    return null;
  }
  const tone = input.tone && BADGE_TONES.includes(input.tone) ? input.tone : 'neutral';
  const label = ntNavText(input.label);
  const max = typeof input.max === 'number' && Number.isInteger(input.max) && input.max > 0 ? input.max : 99;
  return { value: count ?? (text as string), tone, max, ...(label ? { label } : {}), ...(input.dot === true ? { dot: true } : {}) };
}

export function ntNavClassNames(value: unknown, path: string, issues: NtNavIssue[]): readonly string[] {
  if (value === undefined || value === null || value === '') return [];
  const names = typeof value === 'string' ? value.trim().split(/\s+/) : [];
  const valid = names.filter((name) => CLASS_NAME.test(name) && !name.startsWith('nt-'));
  if (typeof value !== 'string' || valid.length !== names.length || valid.length > 5) {
    issues.push(ntNavIssue('invalid-class', `${path}.className`, 'Class names must be valid identifiers, not nt- prefixed, at most five.', 'warning'));
  }
  return valid.slice(0, 5);
}

function names(value: unknown): readonly string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 50 || !value.every((item) => typeof item === 'string' && NAME.test(item))) return null;
  return value as readonly string[];
}

export function ntNavVisibility(value: unknown, path: string, issues: NtNavIssue[]): NtNavVisibility | null {
  if (value === undefined || value === null) return null;
  const input = value as Record<string, unknown>;
  const lists = {
    permissions: names(input.permissions),
    anyPermissions: names(input.anyPermissions),
    roles: names(input.roles),
    flags: names(input.flags),
    conditions: names(input.conditions),
  };
  const authenticated = input.authenticated;
  if (
    typeof value !== 'object' ||
    Array.isArray(value) ||
    (authenticated !== undefined && typeof authenticated !== 'boolean') ||
    Object.values(lists).some((list) => list === null)
  ) {
    // Fail closed: an unreadable rule hides the item rather than showing it.
    issues.push(ntNavIssue('invalid-visibility', `${path}.visibleWhen`, 'Visibility rules are lists of names and an optional authenticated flag. The item stays hidden.'));
    return { conditions: ['__invalid__'] };
  }
  const result: Record<string, unknown> = {};
  if (typeof authenticated === 'boolean') result.authenticated = authenticated;
  for (const [key, list] of Object.entries(lists)) if (list && list.length > 0) result[key] = list;
  return result as NtNavVisibility;
}
