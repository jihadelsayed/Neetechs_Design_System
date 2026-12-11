import { clearAppearanceCache } from './cache.js';
import {
  ntApplyAppearancePresentation,
  ntAppearancePresentation,
} from './presentation.js';
import {
  ntClearAppearanceRecord,
  ntGetLocalAppearanceStorage,
  ntReadAppearanceRecord,
  ntWriteAppearanceRecord,
  type NtAppearanceRecord,
  type NtAppearanceStorage,
} from './storage.js';
import {
  createAppearanceController,
  type AppearanceController,
  type ThemeEnvironmentOptions,
} from './theme-controller.js';
import type {
  NtAccentPreference,
  NtAppearanceConfig,
  NtAppearanceIssue,
  NtAppearanceManagerState,
  NtAppearancePreference,
  NtAppearanceThemeOption,
  NtBrandingConfig,
  NtBuiltInThemeChoice,
  NtDensityPreference,
  NtResolvedAppearanceState,
  NtSystemPreference,
  NtThemeChoice,
  NtThemeDefinition,
} from './types.js';
import {
  NT_BUILT_IN_THEME_CHOICES,
  ntIsBuiltInThemeChoice,
  ntValidateAppearanceConfig,
  ntValidateBranding,
  ntValidateThemeDefinition,
} from './validation.js';

/** Default visible labels. Applications pass translated labels through options.labels. */
export const NT_THEME_CHOICE_LABELS: Readonly<Record<NtBuiltInThemeChoice, string>> = Object.freeze({
  system: 'System',
  light: 'Light',
  dark: 'Dark',
  'high-contrast': 'High contrast',
});

export interface NtAppearanceManagerOptions
  extends Pick<ThemeEnvironmentOptions, 'documentRef' | 'matchMediaRef' | 'cookieString' | 'serverPreference' | 'fallbackResolved'> {
  /** Translated labels for the built-in choices. */
  readonly labels?: Partial<Record<NtBuiltInThemeChoice, string>>;
}

export type NtAppearanceManagerListener = (state: NtAppearanceManagerState) => void;

export interface NtSetBrandingOptions {
  /** Store the override in the manager record. Default true. */
  readonly persist?: boolean;
}

export interface NtAppearanceManager {
  /** Resolves stored and system preferences and applies them. Idempotent. */
  initialize(): NtAppearanceManagerState;
  getState(): NtAppearanceManagerState;
  /** Validation findings from the configuration and later registrations. */
  getIssues(): readonly NtAppearanceIssue[];
  /** Returns false when switching is locked or the choice is not available. */
  setTheme(choice: NtThemeChoice): boolean;
  setAccent(accent: NtAccentPreference): boolean;
  setDensity(density: NtDensityPreference): boolean;
  setReducedMotion(value: NtSystemPreference): boolean;
  /** Merges runtime branding over the configured branding; null clears runtime overrides. */
  setBranding(branding: NtBrandingConfig | null, options?: NtSetBrandingOptions): readonly NtAppearanceIssue[];
  /** Registers a custom theme; returns the validation findings (errors mean it was rejected). */
  registerTheme(definition: NtThemeDefinition): readonly NtAppearanceIssue[];
  unregisterTheme(id: string): boolean;
  getThemeOptions(): readonly NtAppearanceThemeOption[];
  /** The registered definition for a custom theme id, or null. */
  getThemeDefinition(id: string): NtThemeDefinition | null;
  /** Restores configured defaults and clears the manager record and local preference cache. */
  reset(): NtAppearanceManagerState;
  subscribe(listener: NtAppearanceManagerListener): () => void;
  /** Detaches listeners. Applied attributes stay so the page does not flash. */
  destroy(): void;
  /** The underlying controller, for integrations that already use it. */
  readonly controller: AppearanceController;
}

function sameBranding(a: NtBrandingConfig, b: NtBrandingConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Creates the centralized appearance manager. One per document.
 *
 * Precedence (highest first): forced colors > high contrast > custom theme >
 * branding > accent preset > theme. The shared preference follows the
 * controller order backend > cookie > cache > configured default.
 */
export function createAppearanceManager(
  config: NtAppearanceConfig = {},
  options: NtAppearanceManagerOptions = {},
): NtAppearanceManager {
  const validated = ntValidateAppearanceConfig(config);
  const settings = validated.value;
  const issues: NtAppearanceIssue[] = [...validated.issues];
  const labels = { ...NT_THEME_CHOICE_LABELS, ...options.labels };

  const storage: NtAppearanceStorage | null = settings.persistence.enabled
    ? settings.persistence.storage === undefined
      ? ntGetLocalAppearanceStorage()
      : settings.persistence.storage
    : null;
  const storageKey = settings.persistence.storageKey;

  const controller = createAppearanceController({
    documentRef: options.documentRef,
    matchMediaRef: options.matchMediaRef,
    cookieString: options.cookieString,
    serverPreference: options.serverPreference ?? null,
    fallbackResolved: options.fallbackResolved,
    storage,
    useCache: settings.persistence.enabled,
  } as ThemeEnvironmentOptions);

  const registry = new Map<string, NtThemeDefinition>(settings.themes.map((theme) => [theme.id, theme]));
  const listeners = new Set<NtAppearanceManagerListener>();
  let customId: string | null = null;
  let runtimeBranding: NtBrandingConfig = {};
  let appliedProperties: string[] = [];
  let initialized = false;
  let unsubscribeController: (() => void) | null = null;

  const getDocumentRoot = (): HTMLElement | null => {
    const doc = options.documentRef !== undefined ? options.documentRef : typeof document === 'undefined' ? null : document;
    return doc?.documentElement ?? null;
  };

  function themeOptions(): NtAppearanceThemeOption[] {
    const choices = settings.availableThemes ?? [...NT_BUILT_IN_THEME_CHOICES, ...registry.keys()];
    return choices
      .filter((choice) => ntIsBuiltInThemeChoice(choice) || registry.has(choice))
      .map((choice) => {
        if (ntIsBuiltInThemeChoice(choice)) {
          return {
            id: choice,
            label: labels[choice],
            kind: 'built-in' as const,
            base: choice === 'light' || choice === 'dark' ? choice : null,
          };
        }
        const theme = registry.get(choice)!;
        return { id: choice, label: theme.label, kind: 'custom' as const, base: theme.base };
      });
  }

  const isAvailable = (choice: NtThemeChoice): boolean => themeOptions().some((option) => option.id === choice);

  /** A custom theme applies only while the shared preference still matches its base. */
  function effectiveCustom(appearance: NtResolvedAppearanceState): NtThemeDefinition | null {
    if (!customId) return null;
    const theme = registry.get(customId);
    if (!theme || appearance.preference.theme !== theme.base || appearance.preference.highContrast === true) return null;
    return theme;
  }

  function branding(): NtBrandingConfig {
    return { ...settings.branding, ...runtimeBranding };
  }

  function computeState(): NtAppearanceManagerState {
    const appearance = controller.getResolvedAppearance();
    const custom = effectiveCustom(appearance);
    const highContrast = appearance.resolved.contrast === 'high' || appearance.resolved.forcedColors;
    const theme: NtThemeChoice = custom
      ? custom.id
      : appearance.preference.highContrast === true
        ? 'high-contrast'
        : appearance.preference.theme;
    return Object.freeze({
      theme,
      appearance,
      customTheme: highContrast ? null : custom,
      branding: Object.freeze(branding()),
      allowThemeSwitching: settings.allowThemeSwitching,
      availableThemes: Object.freeze(themeOptions()),
    });
  }

  let state = computeState();

  function persistRecord(): void {
    if (!settings.persistence.enabled) return;
    const record: NtAppearanceRecord = { version: 1, customTheme: customId, branding: runtimeBranding };
    ntWriteAppearanceRecord(storage, storageKey, record);
  }

  function render(): NtAppearanceManagerState {
    // Drop a custom selection that no longer matches the shared preference
    // (for example the user switched to light in MyAccount).
    if (customId && !effectiveCustom(controller.getResolvedAppearance())) {
      customId = null;
      persistRecord();
    }
    state = computeState();
    const root = getDocumentRoot();
    if (root) {
      appliedProperties = ntApplyAppearancePresentation(
        root,
        ntAppearancePresentation({
          customTheme: state.customTheme,
          branding: state.branding,
          highContrast: state.appearance.resolved.contrast === 'high' || state.appearance.resolved.forcedColors,
        }),
        appliedProperties,
      );
    }
    for (const listener of [...listeners]) listener(state);
    return state;
  }

  function choicePreference(choice: NtThemeChoice): Partial<NtAppearancePreference> | null {
    if (choice === 'high-contrast') return { highContrast: true };
    if (choice === 'system' || choice === 'light' || choice === 'dark') return { theme: choice as NtAppearancePreference['theme'], highContrast: 'system' };
    const theme = registry.get(choice);
    return theme ? { theme: theme.base, highContrast: 'system' } : null;
  }

  function configuredPreference(): NtAppearancePreference {
    return {
      theme: 'system',
      accent: settings.accent,
      density: settings.density,
      reduceMotion: 'system',
      highContrast: 'system',
      ...choicePreference(settings.theme),
    } as NtAppearancePreference;
  }

  /** Applies a theme choice without the switching guard (initialization and locks). */
  function applyChoice(choice: NtThemeChoice, persist: boolean): void {
    const partial = choicePreference(choice);
    if (!partial) return;
    customId = registry.has(choice) ? choice : null;
    controller.updatePreference(partial, persist ? { source: 'backend' } : { source: 'default', updateCache: false });
  }

  return {
    controller,

    initialize(): NtAppearanceManagerState {
      if (initialized) return state;
      initialized = true;
      const bootstrapped = controller.initialize();
      const record = ntReadAppearanceRecord(storage, storageKey);
      runtimeBranding = record.branding;

      if (bootstrapped.source === 'default' || bootstrapped.source === 'system') {
        controller.setPreference(configuredPreference(), { source: 'default', updateCache: false });
        customId = registry.has(settings.theme) ? settings.theme : null;
      } else {
        customId = record.customTheme && registry.has(record.customTheme) ? record.customTheme : null;
      }

      if (!settings.allowThemeSwitching) {
        applyChoice(settings.theme, false);
      } else if (!isAvailable(computeState().theme)) {
        applyChoice(settings.theme, false);
      }

      unsubscribeController = controller.subscribe(() => {
        render();
      });
      return render();
    },

    getState: () => state,
    getIssues: () => [...issues],

    setTheme(choice: NtThemeChoice): boolean {
      if (!settings.allowThemeSwitching || !isAvailable(choice)) return false;
      const partial = choicePreference(choice);
      if (!partial) return false;
      customId = registry.has(choice) ? choice : null;
      persistRecord();
      controller.updatePreference(partial, { source: 'backend' });
      if (!initialized) render();
      return true;
    },

    setAccent(accent: NtAccentPreference): boolean {
      const next = controller.updatePreference({ accent });
      return next.preference.accent === accent;
    },

    setDensity(density: NtDensityPreference): boolean {
      const next = controller.updatePreference({ density });
      return next.preference.density === density;
    },

    setReducedMotion(value: NtSystemPreference): boolean {
      const next = controller.updatePreference({ reduceMotion: value });
      return next.preference.reduceMotion === value;
    },

    setBranding(input: NtBrandingConfig | null, brandingOptions: NtSetBrandingOptions = {}): readonly NtAppearanceIssue[] {
      const result = ntValidateBranding(input ?? {});
      const next = input === null ? {} : { ...runtimeBranding, ...result.value };
      if (!sameBranding(next, runtimeBranding)) {
        runtimeBranding = next;
        if (brandingOptions.persist !== false) persistRecord();
        render();
      }
      return result.issues;
    },

    registerTheme(definition: NtThemeDefinition): readonly NtAppearanceIssue[] {
      const result = ntValidateThemeDefinition(definition);
      issues.push(...result.issues);
      if (!result.value) return result.issues;
      registry.set(result.value.id, result.value);
      render();
      return result.issues;
    },

    unregisterTheme(id: string): boolean {
      if (!registry.delete(id)) return false;
      if (customId === id) {
        customId = null;
        persistRecord();
      }
      render();
      return true;
    },

    getThemeOptions: () => themeOptions(),
    getThemeDefinition: (id: string) => registry.get(id) ?? null,

    reset(): NtAppearanceManagerState {
      ntClearAppearanceRecord(storage, storageKey);
      if (settings.persistence.enabled) clearAppearanceCache(storage);
      runtimeBranding = {};
      customId = registry.has(settings.theme) ? settings.theme : null;
      controller.setPreference(configuredPreference(), { source: 'default', updateCache: false });
      return render();
    },

    subscribe(listener: NtAppearanceManagerListener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    destroy(): void {
      unsubscribeController?.();
      unsubscribeController = null;
      controller.destroy();
      listeners.clear();
      initialized = false;
    },
  };
}
