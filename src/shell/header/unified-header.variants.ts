import type { NtHeaderConfig, NtHeaderRegion, NtHeaderVariant } from './unified-header.types.js';

export interface NtHeaderVariantPreset {
  /** Regions rendered by default; explicit configuration overrides each one. */
  readonly regions: Readonly<Record<NtHeaderRegion, boolean>>;
  readonly presentation: NonNullable<NtHeaderConfig['presentation']>;
}

const ALL: Readonly<Record<NtHeaderRegion, boolean>> = { brand: true, navigation: true, search: true, actions: true, account: true };

/**
 * Variants are presets over one renderer: which regions show by default, the
 * default positioning and a modifier class (nt-header--<variant>) for spacing
 * and surface. No variant has its own markup or behavior.
 */
export const NT_HEADER_VARIANTS: Readonly<Record<NtHeaderVariant, NtHeaderVariantPreset>> = Object.freeze({
  dashboard: { regions: ALL, presentation: 'sticky' },
  public: { regions: { ...ALL, search: false }, presentation: 'standard' },
  minimal: { regions: { brand: true, navigation: false, search: false, actions: false, account: true }, presentation: 'standard' },
  auth: { regions: { brand: true, navigation: false, search: false, actions: true, account: false }, presentation: 'standard' },
  transparent: { regions: { ...ALL, search: false }, presentation: 'standard' },
  compact: { regions: ALL, presentation: 'sticky' },
  custom: { regions: ALL, presentation: 'standard' },
});

export function ntIsHeaderVariant(value: unknown): value is NtHeaderVariant {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NT_HEADER_VARIANTS, value);
}
