import { ntGetInlineArrowKeys } from '../behaviors/direction.js';
import { NT_KEYS } from '../behaviors/keyboard.js';

/**
 * Keyboard support for a rendered navigation tree (`.nt-nav`), following
 * the disclosure navigation pattern: every entry stays in the Tab order, and
 * arrow keys add quick movement.
 *
 * - Up / Down: previous / next visible entry. Home / End: first / last.
 * - Inline end (Right in LTR, Left in RTL): expand a collapsed group, or
 *   move into an expanded one.
 * - Inline start: collapse an expanded group, or move to the parent group.
 * - Enter / Space: native link and button activation.
 */
export interface NtNavKeyboardOptions {
  readonly root: HTMLElement;
  /** Called to expand or collapse a group; the engine owns the state. */
  readonly onExpand: (id: string, expanded: boolean) => void;
  /**
   * Markup contract. Defaults match `.nt-nav`; the configurable sidebar
   * passes its `.nt-sidebar` selectors. Entries carry data-nt-nav-id.
   */
  readonly selectors?: NtNavKeyboardSelectors;
}

export interface NtNavKeyboardSelectors {
  /** Every focusable entry, groups included. */
  readonly entry: string;
  /** Group toggles (subset of entry). */
  readonly toggle: string;
  /** The container of a group's children, placed right after its toggle. */
  readonly nested: string;
}

const NAV_SELECTORS: NtNavKeyboardSelectors = { entry: '.nt-nav__link', toggle: '.nt-nav__toggle', nested: '.nt-nav__list--nested' };

export interface NtNavKeyboardController {
  destroy(): void;
}

function visibleEntries(root: HTMLElement, selectors: NtNavKeyboardSelectors): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selectors.entry)).filter(
    (element) => !element.closest('[hidden], [inert]') && element.getClientRects().length > 0 && !element.hasAttribute('disabled') && element.getAttribute('aria-disabled') !== 'true',
  );
}

function parentToggle(entry: HTMLElement, selectors: NtNavKeyboardSelectors): HTMLElement | null {
  const container = entry.parentElement?.closest(selectors.nested);
  return (container?.previousElementSibling as HTMLElement | null) ?? null;
}

export function ntCreateNavKeyboard(options: NtNavKeyboardOptions): NtNavKeyboardController {
  const { root, onExpand } = options;
  const selectors = options.selectors ?? NAV_SELECTORS;

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>(selectors.entry) : null;
    if (!target || !root.contains(target)) return;
    const entries = visibleEntries(root, selectors);
    const index = entries.indexOf(target);
    const { previous, next } = ntGetInlineArrowKeys(root);
    const id = target.dataset.ntNavId ?? '';
    const isToggle = target.matches(selectors.toggle);
    const expanded = target.getAttribute('aria-expanded') === 'true';
    let focus: HTMLElement | null | undefined;

    switch (event.key) {
      case NT_KEYS.arrowDown:
        focus = entries[index + 1];
        break;
      case NT_KEYS.arrowUp:
        focus = entries[index - 1];
        break;
      case NT_KEYS.home:
        focus = entries[0];
        break;
      case NT_KEYS.end:
        focus = entries[entries.length - 1];
        break;
      case next:
        if (isToggle && !expanded) {
          onExpand(id, true);
          event.preventDefault();
          return;
        }
        if (isToggle && expanded) focus = entries[index + 1];
        break;
      case previous:
        if (isToggle && expanded) {
          onExpand(id, false);
          event.preventDefault();
          return;
        }
        focus = parentToggle(target, selectors);
        break;
      default:
        return;
    }
    if (focus) {
      event.preventDefault();
      focus.focus();
    }
  };

  root.addEventListener('keydown', handleKeyDown);
  return {
    destroy: () => root.removeEventListener('keydown', handleKeyDown),
  };
}
