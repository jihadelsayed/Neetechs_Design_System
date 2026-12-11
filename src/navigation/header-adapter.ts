import type { NtHeaderEntry, NtHeaderNavItem, NtHeaderSection } from '../shell/header/unified-header.types.js';
import { ntRenderHeaderIcon, type NtHeaderIcon } from '../shell/header/unified-header.icons.js';
import type { NtNavItemInput, NtNavView } from './types.js';

/**
 * Bridges between the engine and the existing unified header contract
 * (NtHeaderConfig.navigation), so current header integrations keep working
 * while their menus move to the shared engine.
 */

function headerIcon(name: string | null): NtHeaderIcon | undefined {
  return name && ntRenderHeaderIcon(name as NtHeaderIcon) !== '' ? (name as NtHeaderIcon) : undefined;
}

function headerEntries(views: readonly NtNavView[]): NtHeaderEntry[] {
  const entries: NtHeaderEntry[] = [];
  for (const view of views) {
    if (view.kind === 'group' || view.kind === 'section') {
      entries.push(...headerEntries(view.children));
      continue;
    }
    const entry = headerEntry(view);
    if (entry) entries.push(entry);
  }
  return entries;
}

function sections(children: readonly NtNavView[]): { sections?: NtHeaderSection[] } {
  const result: NtHeaderSection[] = [];
  for (const child of children) {
    if (child.kind !== 'group' && child.kind !== 'section') continue;
    const entries = headerEntries(child.children);
    if (entries.length) result.push({ id: child.id, label: child.text, children: entries });
  }
  return result.length ? { sections: result } : {};
}

function headerEntry(view: NtNavView): NtHeaderEntry | null {
  if (view.kind !== 'route' && view.kind !== 'link' && view.kind !== 'action') return null;
  const icon = headerIcon(view.icon);
  const base = {
    id: view.id,
    label: view.text,
    ...(view.description ? { description: view.description } : {}),
    ...(icon ? { icon } : {}),
    ...(view.disabled ? { disabled: true } : {}),
    ...(view.badge ? { badge: { value: view.badge.value, ...(view.badge.label ? { label: view.badge.label } : {}) } } : {}),
  };
  if (view.kind === 'route') return { kind: 'link', ...base, href: view.route, internal: true, ...(view.active ? { current: true } : {}) };
  if (view.kind === 'link') return { kind: 'link', ...base, href: view.href, ...(view.target === '_blank' ? { newTab: true } : {}) };
  return { kind: 'action', ...base, action: view.action, ...(view.danger ? { danger: true } : {}) };
}

/**
 * Engine view → header navigation. A top-level group becomes a dropdown; its
 * direct entries are the panel list and each nested group or section becomes
 * a labelled panel section (deeper levels flatten into that section).
 * Top-level sections become groups; dividers are dropped.
 */
export function ntToHeaderNavigation(items: readonly NtNavView[]): NtHeaderNavItem[] {
  const result: NtHeaderNavItem[] = [];
  for (const view of items) {
    if (view.kind === 'divider') continue;
    if (view.kind === 'group' || view.kind === 'section') {
      const icon = view.kind === 'group' ? headerIcon(view.icon) : undefined;
      result.push({
        kind: 'group',
        id: view.id,
        label: view.text,
        children: headerEntries(view.children.filter((child) => child.kind !== 'group' && child.kind !== 'section')),
        ...sections(view.children),
        ...(icon ? { icon } : {}),
        ...(view.inActiveTrail ? { current: true } : {}),
      });
      continue;
    }
    const entry = headerEntry(view);
    if (entry) result.push(entry);
  }
  return result;
}

/**
 * Header navigation → engine input, for migrating existing menus. Internal
 * links with an absolute path become routes; everything else stays a link.
 */
export function ntFromHeaderNavigation(items: readonly NtHeaderNavItem[]): NtNavItemInput[] {
  const convert = (item: NtHeaderNavItem): NtNavItemInput => {
    const base = {
      id: item.id,
      label: item.label,
      ...(item.description ? { description: item.description } : {}),
      ...(item.icon ? { icon: item.icon } : {}),
      ...(item.disabled ? { disabled: true } : {}),
    };
    if (item.kind === 'group') {
      return {
        ...base,
        children: [
          ...item.children.map(convert),
          ...(item.sections ?? []).map((section) => ({ kind: 'section' as const, id: section.id, label: section.label, children: section.children.map(convert) })),
        ],
      };
    }
    if (item.kind === 'action') return { ...base, action: item.action, ...(item.danger ? { danger: true } : {}) };
    return item.internal && item.href.startsWith('/') && !item.href.startsWith('//')
      ? { ...base, route: item.href }
      : { ...base, href: item.href };
  };
  return items.map(convert);
}
