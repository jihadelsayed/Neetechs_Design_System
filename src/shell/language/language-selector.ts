import { ntCreateAccountMenu, type NtAccountMenuController } from '../../behaviors/navigation.js';
import { ntFilterChoices } from '../header/choice-filter.js';
import { ntHeaderChoiceControl, ntRenderHeaderChoices, ntRenderHeaderDisclosure } from '../header/unified-header.js';
import { ntRenderHeaderIcon } from '../header/unified-header.icons.js';
import type { NtHeaderChoiceMenu } from '../header/unified-header.types.js';

/** One selectable language. */
export interface NtLanguage {
  /** Locale id used by the application and in route prefixes, for example "sv" or "pt-BR". */
  readonly code: string;
  /** The language's own name: "Svenska", "العربية". */
  readonly nativeName: string;
  /** Name in the current interface language, shown as a second line when it differs. */
  readonly name?: string;
  readonly disabled?: boolean;
}

export interface NtLanguageMenuOptions {
  readonly languages: readonly NtLanguage[];
  readonly current: string;
  /** Localized control name. Default "Language". */
  readonly label?: string;
  /** Action reported to the host. Default "language". */
  readonly action?: string;
  /** Localized URL per language: choices become links that work without script. */
  readonly href?: (code: string) => string;
  /** Show a filter field. Default: from 10 languages, when labels are given. */
  readonly filter?: { readonly label: string; readonly emptyLabel: string };
}

export const NT_LANGUAGE_FILTER_FROM = 10;

/**
 * The one language menu for headers, footers, sign-in pages and settings:
 * pass the result as the header's `language` content, or to
 * ntRenderLanguageSelector for a standalone control.
 */
export function ntCreateLanguageMenu(options: NtLanguageMenuOptions): NtHeaderChoiceMenu {
  const action = options.action ?? 'language';
  return {
    label: options.label ?? 'Language',
    selectedId: options.current,
    showSelected: true,
    ...(options.filter && options.languages.length >= NT_LANGUAGE_FILTER_FROM ? { filter: options.filter } : {}),
    choices: options.languages.map((language) => ({
      id: language.code,
      label: language.nativeName,
      action,
      code: language.code.toUpperCase(),
      lang: language.code,
      ...(language.name && language.name !== language.nativeName ? { description: language.name } : {}),
      ...(language.disabled ? { disabled: true } : {}),
      ...(options.href ? { href: options.href(language.code) } : {}),
    })),
  };
}

export interface NtLocaleHrefOptions {
  /** Every locale that can be a path prefix. */
  readonly locales: readonly string[];
  /** Locale served without a prefix, if any. */
  readonly unprefixed?: string;
}

/**
 * The same page in another locale: replaces (or adds) the leading locale
 * segment and keeps the rest of the path, the query and the fragment.
 * Accepts a path or absolute URL and returns a root-relative URL.
 */
export function ntLocaleHref(url: string, locale: string, options: NtLocaleHrefOptions): string {
  const match = /^(?:[a-z][a-z0-9+.-]*:)?(?:\/\/[^/?#]*)?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(url);
  const known = new Map(options.locales.map((value) => [value.toLowerCase(), value]));
  const segments = (match?.[1] ?? '/').split('/').filter((segment, index) => index > 0 || segment !== '');
  if (segments.length && known.has((segments[0] ?? '').toLowerCase())) segments.shift();
  const rest = segments.join('/');
  const prefix = locale === options.unprefixed ? '' : `/${locale}`;
  // Collapsing leading slashes keeps the result on this origin.
  const path = `${prefix}/${rest}`.replace(/^\/{2,}/, '/');
  return path + (match?.[2] ?? '') + (match?.[3] ?? '');
}

/** Standalone language control. Pure markup; ntMountLanguageSelector adds behavior. */
export function ntRenderLanguageSelector(menu: NtHeaderChoiceMenu, id = 'nt-language'): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)) throw new Error('ntRenderLanguageSelector: invalid id.');
  const control = ntHeaderChoiceControl(menu);
  return `<div class="nt-language-selector" id="${id}">${ntRenderHeaderDisclosure(id, control.name, `${ntRenderHeaderIcon('language')}${control.content}`, `<div class="nt-profile-menu__section">${ntRenderHeaderChoices(menu, id)}</div>`)}</div>`;
}

export interface NtLanguageSelectorMountOptions {
  readonly id?: string;
  /** Return true when the host handled the change and the link must not be followed. */
  readonly onSelect?: (code: string) => void | boolean;
}

export interface NtLanguageSelectorMount {
  update(menu: NtHeaderChoiceMenu): void;
  destroy(): void;
}

export function ntMountLanguageSelector(host: HTMLElement, menu: NtHeaderChoiceMenu, options: NtLanguageSelectorMountOptions = {}): NtLanguageSelectorMount {
  let disclosure: NtAccountMenuController | null = null;
  let markup = '';
  const render = (next: NtHeaderChoiceMenu): void => {
    const fresh = ntRenderLanguageSelector(next, options.id);
    if (fresh === markup) return;
    const focused = host.contains(host.ownerDocument.activeElement);
    disclosure?.destroy();
    markup = fresh;
    host.innerHTML = fresh;
    const trigger = host.querySelector<HTMLElement>('[data-nt-header-disclosure]')!;
    disclosure = ntCreateAccountMenu({ trigger, panel: trigger.nextElementSibling as HTMLElement });
    if (focused) trigger.focus({ preventScroll: true });
  };
  const onClick = (event: MouseEvent): void => {
    const choice = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-nt-header-item]') : null;
    if (!choice || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const handled = options.onSelect?.(choice.dataset.ntHeaderItem ?? '');
    if (handled === true) event.preventDefault();
    disclosure?.close();
  };
  const onInput = (event: Event): void => {
    if (event.target instanceof HTMLInputElement && event.target.hasAttribute('data-nt-choice-filter')) ntFilterChoices(event.target);
  };
  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);
  render(menu);
  return {
    update: render,
    destroy() {
      host.removeEventListener('click', onClick);
      host.removeEventListener('input', onInput);
      disclosure?.destroy();
      host.replaceChildren();
    },
  };
}
