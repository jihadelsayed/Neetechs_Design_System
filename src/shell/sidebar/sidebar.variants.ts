import type { NtSidebarRegion, NtSidebarVariant } from './sidebar.types.js';

export interface NtSidebarVariantPreset {
  readonly regions: Readonly<Record<NtSidebarRegion, boolean>>;
  readonly collapsible: boolean;
  readonly collapsed: boolean;
  /** 'always' keeps the sidebar a drawer at every width. */
  readonly offcanvas: 'lg' | 'always';
}

const ALL: Readonly<Record<NtSidebarRegion, boolean>> = { brand: true, top: true, search: true, navigation: true, bottom: true, footer: true };

/**
 * Variants are presets over one renderer and controller: default regions,
 * collapse behavior and a modifier class (nt-sidebar-frame--<variant>). The
 * position (start or end) is separate and applies to every variant.
 */
export const NT_SIDEBAR_VARIANTS: Readonly<Record<NtSidebarVariant, NtSidebarVariantPreset>> = Object.freeze({
  standard: { regions: ALL, collapsible: false, collapsed: false, offcanvas: 'lg' },
  compact: { regions: ALL, collapsible: true, collapsed: false, offcanvas: 'lg' },
  icons: { regions: { ...ALL, search: false }, collapsible: false, collapsed: true, offcanvas: 'lg' },
  collapsible: { regions: ALL, collapsible: true, collapsed: false, offcanvas: 'lg' },
  fixed: { regions: ALL, collapsible: true, collapsed: false, offcanvas: 'lg' },
  floating: { regions: ALL, collapsible: true, collapsed: false, offcanvas: 'lg' },
  drawer: { regions: ALL, collapsible: false, collapsed: false, offcanvas: 'always' },
  rail: { regions: { brand: true, top: false, search: false, navigation: true, bottom: true, footer: false }, collapsible: false, collapsed: true, offcanvas: 'lg' },
  custom: { regions: ALL, collapsible: true, collapsed: false, offcanvas: 'lg' },
});

export function ntIsSidebarVariant(value: unknown): value is NtSidebarVariant {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NT_SIDEBAR_VARIANTS, value);
}
