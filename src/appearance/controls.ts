import { ntCreateMenu, type NtMenuController } from '../behaviors/dropdown.js';
import { ntEscapeHtml as escape } from '../utils/html.js';
import { ntCheckBrandContrast } from './contrast.js';
import type { NtAppearanceManager } from './manager.js';
import type {
  NtAccentPreference,
  NtAppearanceManagerState,
  NtAppearanceThemeOption,
  NtBrandingConfig,
  NtBuiltInThemeChoice,
  NtDensityPreference,
  NtThemeChoice,
} from './types.js';

/**
 * Framework-free appearance controls. Each renderer returns HTML from the
 * manager state and is usable on its own (SSR included); the mount
 * controller wires any combination of them to a manager. Controls are built
 * from existing components: segmented controls, choice cards, dropdown
 * menus, fields and buttons. All inputs are native, so keyboard behavior
 * (arrow keys in radio groups, Space, Enter) comes from the platform.
 */

/** Closed, decorative icon set. No user-provided SVG. */
const ICONS = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  dark: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  'high-contrast': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  custom: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-.5-.3-.9-.3-1.4 0-.8.7-1.5 1.5-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
} as const;

export type NtAppearanceIcon = keyof typeof ICONS;

export function ntRenderAppearanceIcon(name: NtAppearanceIcon, className = 'nt-appearance-icon'): string {
  return `<svg class="${escape(className)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
}

function iconFor(option: NtAppearanceThemeOption): string {
  return ntRenderAppearanceIcon(option.kind === 'custom' ? 'custom' : (option.id as NtBuiltInThemeChoice));
}

/** Visible text. English defaults; pass translations through `labels`. */
export interface NtAppearanceControlLabels {
  readonly theme: string;
  readonly density: string;
  readonly accent: string;
  readonly branding: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly preview: string;
  readonly previewTitle: string;
  readonly previewBody: string;
  readonly previewAction: string;
  readonly reset: string;
  readonly contrastOk: string;
  readonly contrastLow: string;
  readonly densities: Readonly<Record<NtDensityPreference, string>>;
  readonly accents: Readonly<Record<NtAccentPreference, string>>;
}

export const NT_APPEARANCE_CONTROL_LABELS: NtAppearanceControlLabels = Object.freeze({
  theme: 'Theme',
  density: 'Density',
  accent: 'Accent color',
  branding: 'Brand colors',
  primaryColor: 'Primary color',
  accentColor: 'Highlight color',
  preview: 'Preview',
  previewTitle: 'Project overview',
  previewBody: 'Sample content in the selected appearance.',
  previewAction: 'Primary action',
  reset: 'Reset to defaults',
  contrastOk: 'Contrast meets WCAG AA in light and dark themes.',
  contrastLow: 'Contrast is too low:',
  densities: Object.freeze({ compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious' }),
  accents: Object.freeze({ blue: 'Blue', orange: 'Orange', green: 'Green', purple: 'Purple', neutral: 'Neutral' }),
});

export type NtAppearanceLabelsInput = Partial<Omit<NtAppearanceControlLabels, 'densities' | 'accents'>> & {
  readonly densities?: Partial<NtAppearanceControlLabels['densities']>;
  readonly accents?: Partial<NtAppearanceControlLabels['accents']>;
};

function mergeLabels(input: NtAppearanceLabelsInput = {}): NtAppearanceControlLabels {
  return {
    ...NT_APPEARANCE_CONTROL_LABELS,
    ...input,
    densities: { ...NT_APPEARANCE_CONTROL_LABELS.densities, ...input.densities },
    accents: { ...NT_APPEARANCE_CONTROL_LABELS.accents, ...input.accents },
  };
}

export interface NtAppearanceControlOptions {
  /** Prefix for ids and radio group names; unique per control instance. Default nt-appearance. */
  readonly idPrefix?: string;
  readonly labels?: NtAppearanceLabelsInput;
}

const prefixOf = (options: NtAppearanceControlOptions): string =>
  /^[A-Za-z][\w-]{0,40}$/.test(options.idPrefix ?? '') ? (options.idPrefix as string) : 'nt-appearance';

const DENSITIES: readonly NtDensityPreference[] = ['compact', 'comfortable', 'spacious'];
const ACCENTS: readonly NtAccentPreference[] = ['blue', 'orange', 'green', 'purple', 'neutral'];

function radioItem(name: string, control: string, value: string, checked: boolean, content: string, label: string): string {
  return (
    '<span class="nt-segmented-control__item">' +
    `<input class="nt-segmented-control__input" type="radio" id="${escape(name)}-${escape(value)}" name="${escape(name)}" value="${escape(value)}" data-nt-appearance="${control}"${checked ? ' checked' : ''}>` +
    `<label class="nt-segmented-control__label" for="${escape(name)}-${escape(value)}">${content}<span class="nt-segmented-control__text">${escape(label)}</span></label>` +
    '</span>'
  );
}

function group(prefix: string, key: string, legend: string, body: string): string {
  return `<fieldset class="nt-appearance-control" data-nt-appearance-group="${key}"><legend class="nt-appearance-control__legend" id="${escape(prefix)}-${key}-legend">${escape(legend)}</legend>${body}</fieldset>`;
}

/** Theme choices as a segmented control. Empty when switching is locked. */
export function ntRenderThemeSwitcher(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  if (!state.allowThemeSwitching || state.availableThemes.length < 2) return '';
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const items = state.availableThemes
    .map((option) => radioItem(`${prefix}-theme`, 'theme', option.id, option.id === state.theme, iconFor(option), option.label))
    .join('');
  return group(prefix, 'theme', labels.theme, `<div class="nt-segmented-control nt-segmented-control--block nt-appearance-control__options">${items}</div>`);
}

/** Theme choices as cards with a live preview of each theme. Empty when switching is locked. */
export function ntRenderThemeCards(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  if (!state.allowThemeSwitching || state.availableThemes.length < 2) return '';
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const cards = state.availableThemes
    .map((option) => {
      const id = `${prefix}-theme-card-${option.id}`;
      const scope = previewScope(option);
      return (
        '<label class="nt-choice-card nt-appearance-theme-card">' +
        `<input class="nt-choice-card__input" type="radio" id="${escape(id)}" name="${escape(prefix)}-theme-card" value="${escape(option.id)}" data-nt-appearance="theme"${option.id === state.theme ? ' checked' : ''}>` +
        `<span class="nt-choice-card__media nt-appearance-theme-card__media" aria-hidden="true"><span class="nt-appearance-swatch-preview"${scope}><span class="nt-appearance-swatch-preview__bar"></span><span class="nt-appearance-swatch-preview__surface"><span class="nt-appearance-swatch-preview__line"></span><span class="nt-appearance-swatch-preview__action"></span></span></span></span>` +
        `<span class="nt-choice-card__body"><span class="nt-choice-card__title">${iconFor(option)}${escape(option.label)}</span></span>` +
        '<span class="nt-choice-card__indicator" aria-hidden="true"></span>' +
        '</label>'
      );
    })
    .join('');
  return group(prefix, 'theme', labels.theme, `<div class="nt-choice-group nt-appearance-control__cards">${cards}</div>`);
}

/** Scopes a preview to a choice. System previews follow the page; custom tokens are applied on mount via CSSOM. */
function previewScope(option: NtAppearanceThemeOption): string {
  if (option.id === 'high-contrast') return ' data-nt-contrast="high"';
  if (option.kind === 'custom') return ` data-nt-theme="${option.base}" data-nt-appearance-preview-theme="${escape(option.id)}"`;
  return option.base ? ` data-nt-theme="${option.base}" data-nt-contrast="normal"` : '';
}

/** A compact theme menu (trigger button + menu of radio items) for toolbars and headers. */
export function ntRenderThemeMenu(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  if (!state.allowThemeSwitching || state.availableThemes.length < 2) return '';
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const current = state.availableThemes.find((option) => option.id === state.theme) ?? state.availableThemes[0]!;
  const items = state.availableThemes
    .map((option) =>
      `<button type="button" class="nt-dropdown__item" role="menuitemradio" aria-checked="${option.id === state.theme}" data-nt-appearance-theme="${escape(option.id)}">` +
      `<span class="nt-dropdown__item-icon">${iconFor(option)}</span><span class="nt-dropdown__item-main"><span class="nt-dropdown__item-title">${escape(option.label)}</span></span>` +
      '<span class="nt-dropdown__check" aria-hidden="true"></span></button>')
    .join('');
  return (
    `<div class="nt-dropdown nt-appearance-menu" data-nt-appearance-menu>` +
    `<button type="button" class="nt-button nt-button--ghost nt-button--sm nt-dropdown__trigger" id="${escape(prefix)}-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="${escape(prefix)}-menu">` +
    `<span data-nt-appearance-menu-icon>${iconFor(current)}</span><span class="nt-appearance-menu__label">${escape(labels.theme)}</span></button>` +
    `<div class="nt-dropdown__content" id="${escape(prefix)}-menu" role="menu" aria-labelledby="${escape(prefix)}-menu-trigger" hidden>${items}</div>` +
    '</div>'
  );
}

export function ntRenderDensitySelector(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const items = DENSITIES.map((density) =>
    radioItem(`${prefix}-density`, 'density', density, density === state.appearance.preference.density, '', labels.densities[density]),
  ).join('');
  return group(prefix, 'density', labels.density, `<div class="nt-segmented-control nt-segmented-control--block nt-appearance-control__options">${items}</div>`);
}

/** Accent presets. Each swatch previews its own preset through a scoped data-nt-accent. */
export function ntRenderAccentSelector(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const items = ACCENTS.map((accent) => {
    const id = `${prefix}-accent-${accent}`;
    return (
      '<span class="nt-appearance-accent">' +
      `<input class="nt-appearance-accent__input" type="radio" id="${escape(id)}" name="${escape(prefix)}-accent" value="${accent}" data-nt-appearance="accent"${accent === state.appearance.preference.accent ? ' checked' : ''}>` +
      `<label class="nt-appearance-accent__label" for="${escape(id)}"><span class="nt-appearance-accent__swatch" data-nt-accent="${accent}" aria-hidden="true"></span><span class="nt-appearance-accent__text">${escape(labels.accents[accent])}</span></label>` +
      '</span>'
    );
  }).join('');
  return group(prefix, 'accent', labels.accent, `<div class="nt-appearance-accents">${items}</div>`);
}

const toHex = (value: string | undefined, fallback: string): string => {
  if (!value) return fallback;
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${value.slice(1).split('').map((d) => d + d).join('')}`.toLowerCase();
  const rgb = /^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i.exec(value);
  return rgb ? `#${[rgb[1], rgb[2], rgb[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : fallback;
};

/** Status text for brand colors: empty without a primary color, otherwise the WCAG contrast outcome. */
export function ntDescribeBrandContrast(branding: NtBrandingConfig, labels: NtAppearanceLabelsInput = {}): string {
  if (!branding.primaryColor) return '';
  const text = mergeLabels(labels);
  const report = ntCheckBrandContrast({
    primary: branding.primaryColor,
    ...(branding.primaryContrastColor ? { primaryContrast: branding.primaryContrastColor } : {}),
  });
  return report.ok ? text.contrastOk : `${text.contrastLow} ${report.issues.map((item) => item.message).join(' ')}`;
}

function contrastMessage(state: NtAppearanceManagerState, labels: NtAppearanceControlLabels): string {
  return ntDescribeBrandContrast(state.branding, labels);
}

/** Merges translated labels over the English defaults. */
export function ntAppearanceControlLabels(labels: NtAppearanceLabelsInput = {}): NtAppearanceControlLabels {
  return mergeLabels(labels);
}

/** Native color inputs for brand colors, with a live contrast report. */
export function ntRenderBrandColorControls(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  const field = (key: 'primaryColor' | 'accentColor', label: string, fallback: string): string =>
    `<div class="nt-field nt-appearance-color"><label class="nt-field__label" for="${escape(prefix)}-${key}">${escape(label)}</label>` +
    `<input class="nt-appearance-color__input" type="color" id="${escape(prefix)}-${key}" value="${toHex(state.branding[key], fallback)}" data-nt-appearance="${key}"></div>`;
  return group(
    prefix,
    'branding',
    labels.branding,
    `<div class="nt-appearance-colors">${field('primaryColor', labels.primaryColor, '#2563eb')}${field('accentColor', labels.accentColor, '#b45309')}</div>` +
      `<p class="nt-field__help nt-appearance-control__status" role="status" data-nt-appearance-contrast>${escape(contrastMessage(state, labels))}</p>`,
  );
}

/** A small, inert sample of the current appearance. Marked as presentation, not as controls. */
export function ntRenderAppearancePreview(state: NtAppearanceManagerState, options: NtAppearanceControlOptions = {}): string {
  const prefix = prefixOf(options);
  const labels = mergeLabels(options.labels);
  // The sample inherits the appearance of wherever it is placed; the state
  // parameter keeps the renderer signature uniform for panels.
  void state;
  return (
    `<figure class="nt-appearance-preview" aria-labelledby="${escape(prefix)}-preview-caption">` +
    `<figcaption class="nt-appearance-control__legend" id="${escape(prefix)}-preview-caption">${escape(labels.preview)}</figcaption>` +
    '<div class="nt-appearance-preview__frame" aria-hidden="true">' +
    '<span class="nt-appearance-preview__bar"><span class="nt-brand-mark nt-appearance-preview__mark">N</span></span>' +
    `<span class="nt-card nt-appearance-preview__card"><span class="nt-appearance-preview__title">${escape(labels.previewTitle)}</span>` +
    `<span class="nt-appearance-preview__text">${escape(labels.previewBody)}</span>` +
    `<span class="nt-appearance-preview__row"><span class="nt-badge nt-badge--highlight">New</span><span class="nt-button nt-button--primary nt-button--sm">${escape(labels.previewAction)}</span></span></span>` +
    '</div></figure>'
  );
}

export function ntRenderAppearanceReset(options: NtAppearanceControlOptions = {}): string {
  const labels = mergeLabels(options.labels);
  return `<button type="button" class="nt-button nt-button--ghost nt-button--sm nt-appearance-reset" data-nt-appearance-action="reset">${ntRenderAppearanceIcon('reset')}<span>${escape(labels.reset)}</span></button>`;
}

export type NtAppearancePanelSection = 'theme' | 'theme-cards' | 'density' | 'accent' | 'branding' | 'preview' | 'reset';

export interface NtAppearancePanelOptions extends NtAppearanceControlOptions {
  /** Sections in order. Default: theme-cards, density, accent, preview, reset. */
  readonly sections?: readonly NtAppearancePanelSection[];
}

export const NT_APPEARANCE_PANEL_SECTIONS: readonly NtAppearancePanelSection[] = Object.freeze(['theme-cards', 'density', 'accent', 'preview', 'reset']);

/** A complete appearance settings panel composed from the individual controls. */
export function ntRenderAppearancePanel(state: NtAppearanceManagerState, options: NtAppearancePanelOptions = {}): string {
  const sections = options.sections ?? NT_APPEARANCE_PANEL_SECTIONS;
  const render: Record<NtAppearancePanelSection, () => string> = {
    theme: () => ntRenderThemeSwitcher(state, options),
    'theme-cards': () => ntRenderThemeCards(state, options),
    density: () => ntRenderDensitySelector(state, options),
    accent: () => ntRenderAccentSelector(state, options),
    branding: () => ntRenderBrandColorControls(state, options),
    preview: () => ntRenderAppearancePreview(state, options),
    reset: () => ntRenderAppearanceReset(options),
  };
  return `<div class="nt-appearance-panel">${sections.map((section) => render[section]?.() ?? '').join('')}</div>`;
}

/* ------------------------------------------------------------------------ *
 * Header bridge
 * ------------------------------------------------------------------------ */

const HEADER_ACTION_PREFIX = 'nt-appearance-theme:';

/** The header's appearance choice menu, built from the manager. Undefined when locked. */
export function ntAppearanceHeaderMenu(state: NtAppearanceManagerState, label: string) {
  if (!state.allowThemeSwitching || state.availableThemes.length < 2 || !label.trim()) return undefined;
  return {
    label,
    selectedId: state.theme,
    choices: state.availableThemes.map((option) => ({ id: option.id, label: option.label, action: HEADER_ACTION_PREFIX + option.id })),
  };
}

/** Handles an action from ntAppearanceHeaderMenu. Returns false for other actions. */
export function ntHandleAppearanceHeaderAction(manager: NtAppearanceManager, action: string): boolean {
  if (!action.startsWith(HEADER_ACTION_PREFIX)) return false;
  return manager.setTheme(action.slice(HEADER_ACTION_PREFIX.length) as NtThemeChoice);
}

/* ------------------------------------------------------------------------ *
 * Mount
 * ------------------------------------------------------------------------ */

export interface NtAppearanceControlsController {
  /** Re-renders with the current state (focus is restored to the same control). */
  refresh(): void;
  destroy(): void;
}

export interface NtMountAppearanceControlsOptions extends NtAppearancePanelOptions {
  /** Custom renderer for the host content. Default ntRenderAppearancePanel. */
  readonly render?: (state: NtAppearanceManagerState, options: NtAppearancePanelOptions) => string;
}

/**
 * Wires rendered controls inside `host` to a manager: native change events
 * update the manager, manager changes update checked states in place, and
 * a change in the available theme set re-renders. Keeps focus where it was.
 */
export function ntMountAppearanceControls(
  host: HTMLElement,
  manager: NtAppearanceManager,
  options: NtMountAppearanceControlsOptions = {},
): NtAppearanceControlsController {
  const render = options.render ?? ntRenderAppearancePanel;
  const labels = mergeLabels(options.labels);
  let menus: NtMenuController[] = [];
  let optionsKey = '';

  const keyOf = (state: NtAppearanceManagerState): string =>
    JSON.stringify([state.allowThemeSwitching, state.availableThemes.map((option) => [option.id, option.label])]);

  /** Custom theme previews get their validated tokens through CSSOM (no inline style markup). */
  function applyCustomPreviews(): void {
    for (const element of host.querySelectorAll<HTMLElement>('[data-nt-appearance-preview-theme]')) {
      const definition = manager.getThemeDefinition(element.dataset.ntAppearancePreviewTheme ?? '');
      if (!definition) continue;
      for (const [name, value] of Object.entries(definition.tokens)) element.style.setProperty(name, value);
    }
  }

  function wireMenus(): void {
    for (const menu of menus) menu.destroy();
    menus = [];
    for (const root of host.querySelectorAll<HTMLElement>('[data-nt-appearance-menu]')) {
      const trigger = root.querySelector<HTMLElement>('.nt-dropdown__trigger');
      const content = root.querySelector<HTMLElement>('.nt-dropdown__content');
      if (!trigger || !content) continue;
      menus.push(
        ntCreateMenu({
          trigger,
          content,
          itemSelector: '[role="menuitemradio"]',
          onSelect: (item) => {
            const choice = item.dataset.ntAppearanceTheme;
            if (choice) manager.setTheme(choice);
          },
        }),
      );
    }
  }

  function fullRender(): void {
    const state = manager.getState();
    const active = host.ownerDocument.activeElement;
    const focusKey = active && host.contains(active) ? (active as HTMLElement).id : '';
    host.innerHTML = render(state, options);
    optionsKey = keyOf(state);
    wireMenus();
    applyCustomPreviews();
    if (focusKey) host.ownerDocument.getElementById(focusKey)?.focus();
  }

  function sync(state: NtAppearanceManagerState): void {
    if (keyOf(state) !== optionsKey) {
      fullRender();
      return;
    }
    const values: Record<string, string> = {
      theme: String(state.theme),
      density: state.appearance.preference.density,
      accent: state.appearance.preference.accent,
    };
    for (const input of host.querySelectorAll<HTMLInputElement>('input[data-nt-appearance]')) {
      const control = input.dataset.ntAppearance!;
      if (input.type === 'radio' && control in values) input.checked = input.value === values[control];
    }
    for (const item of host.querySelectorAll<HTMLElement>('[data-nt-appearance-theme]')) {
      item.setAttribute('aria-checked', String(item.dataset.ntAppearanceTheme === state.theme));
    }
    const current = state.availableThemes.find((option) => option.id === state.theme);
    const icon = host.querySelector<HTMLElement>('[data-nt-appearance-menu-icon]');
    if (icon && current) icon.innerHTML = iconFor(current);
    const status = host.querySelector<HTMLElement>('[data-nt-appearance-contrast]');
    if (status) status.textContent = contrastMessage(state, labels);
  }

  function onChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const control = input?.dataset?.ntAppearance;
    if (!control) return;
    if (control === 'theme') manager.setTheme(input.value);
    else if (control === 'density') manager.setDensity(input.value as NtDensityPreference);
    else if (control === 'accent') manager.setAccent(input.value as NtAccentPreference);
    else if (control === 'primaryColor' || control === 'accentColor') manager.setBranding({ [control]: input.value });
  }

  function onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input?.type === 'color') onChange(event);
  }

  function onClick(event: Event): void {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-nt-appearance-action="reset"]');
    if (target && host.contains(target)) manager.reset();
  }

  fullRender();
  host.addEventListener('change', onChange);
  host.addEventListener('input', onInput);
  host.addEventListener('click', onClick);
  const unsubscribe = manager.subscribe(sync);

  return {
    refresh: fullRender,
    destroy(): void {
      unsubscribe();
      host.removeEventListener('change', onChange);
      host.removeEventListener('input', onInput);
      host.removeEventListener('click', onClick);
      for (const menu of menus) menu.destroy();
      menus = [];
    },
  };
}
