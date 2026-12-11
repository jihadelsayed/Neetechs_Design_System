import type { ThemeStorage } from './cache.js';
import { getDefaultThemeStorage } from './cache.js';
import { ntValidateBranding } from './validation.js';
import type { NtBrandingConfig, NtThemeChoice } from './types.js';

/**
 * Storage adapters and the appearance manager record.
 *
 * The AppearanceController keeps owning the shared preference (theme,
 * accent, density, motion, contrast) through the cross-app cookie and the
 * `nt_appearance_preference` cache, so MyAccount stays the source of truth.
 * The manager record stores only what that preference cannot express: the
 * selected custom theme and runtime branding overrides.
 *
 * Adapters share the synchronous Storage shape (getItem, setItem,
 * removeItem) so they work during pre-paint bootstrap and on the server. A
 * future MyAccount adapter syncs asynchronously by subscribing to the
 * manager and pushing changes; it does not need an async storage contract.
 */

export type NtAppearanceStorage = ThemeStorage;

/** In-memory storage: tests, embedded apps, or persistence the host does not want. */
export function ntCreateMemoryAppearanceStorage(initial: Record<string, string> = {}): NtAppearanceStorage {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => (values.has(key) ? (values.get(key) as string) : null),
    setItem: (key, value) => {
      values.set(key, String(value));
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

/** localStorage when available (null on the server or when access throws). */
export function ntGetLocalAppearanceStorage(): NtAppearanceStorage | null {
  return getDefaultThemeStorage();
}

export interface NtAppearanceRecord {
  readonly version: 1;
  /** A custom theme id, or null when a built-in choice is active. */
  readonly customTheme: string | null;
  /** Runtime branding set through setBranding(); config branding is not stored. */
  readonly branding: NtBrandingConfig;
}

const EMPTY_RECORD: NtAppearanceRecord = Object.freeze({ version: 1, customTheme: null, branding: Object.freeze({}) });

/** Reads and validates the record. Unknown, invalid or unreadable data returns the empty record. */
export function ntReadAppearanceRecord(storage: NtAppearanceStorage | null, key: string): NtAppearanceRecord {
  if (!storage) return EMPTY_RECORD;
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return EMPTY_RECORD;
  }
  if (!raw) return EMPTY_RECORD;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return EMPTY_RECORD;
    const customTheme = typeof parsed.customTheme === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(parsed.customTheme)
      ? parsed.customTheme
      : null;
    return { version: 1, customTheme, branding: ntValidateBranding(parsed.branding).value };
  } catch {
    return EMPTY_RECORD;
  }
}

/** Writes the record; storage failures (quota, privacy mode) are ignored. */
export function ntWriteAppearanceRecord(storage: NtAppearanceStorage | null, key: string, record: NtAppearanceRecord): void {
  if (!storage) return;
  try {
    if (!record.customTheme && Object.keys(record.branding).length === 0) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(record));
  } catch {
    /* Persistence is best effort. */
  }
}

export function ntClearAppearanceRecord(storage: NtAppearanceStorage | null, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    /* Persistence is best effort. */
  }
}

export function ntRecordWithTheme(record: NtAppearanceRecord, choice: NtThemeChoice, isCustom: boolean): NtAppearanceRecord {
  return { ...record, customTheme: isCustom ? choice : null };
}
