import type { NtDisposable } from '../types/index.js';
import { ntCreateId, ntEnsureId } from './ids.js';
import { NT_KEYS } from './keyboard.js';

/** One selectable option. Labels and descriptions are rendered as text, never HTML. */
export interface NtComboboxItem {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly disabled?: boolean;
}

export interface NtComboboxLabels {
  /** Shown and announced when a query has no matches. */
  readonly noResults: string;
  /** Shown and announced while options are loading. */
  readonly loading: string;
  /** Shown and announced when loading options failed. No technical detail. */
  readonly error: string;
  /** Announced when options are available. */
  readonly results: (count: number) => string;
}

export const NT_COMBOBOX_DEFAULT_LABELS: NtComboboxLabels = {
  noResults: 'No results found',
  loading: 'Loading results',
  error: 'Results could not be loaded',
  results: (count) => (count === 1 ? '1 result available' : `${count} results available`),
};

export type NtComboboxState = 'idle' | 'loading' | 'error';

export interface NtComboboxOptions {
  /** The text input. It receives role="combobox" and keeps DOM focus. */
  input: HTMLInputElement;
  /** The popup element. It receives role="listbox". */
  listbox: HTMLElement;
  /** Optional button that opens and closes the list. Kept out of the tab order. */
  toggle?: HTMLElement | null;
  /** Static options, filtered as the user types. */
  items?: readonly NtComboboxItem[];
  /**
   * Options for a query, for example from an API. Requests are debounced, the
   * previous one is aborted, and a failure shows labels.error.
   */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly NtComboboxItem[]>;
  /** Static filtering. Default: case-insensitive "contains" on the label. */
  filter?: (item: NtComboboxItem, query: string) => boolean;
  /** Typing shorter than this does not open the list. Default 0. */
  minChars?: number;
  /** Milliseconds between the last keystroke and a loadItems request. Default 200. */
  debounce?: number;
  /**
   * Keep text that matches no option. Default false: editing the text clears the
   * selection (onSelect(null) fires), and text that is still not an option
   * when focus leaves is cleared, so what is shown always matches the value.
   */
  allowCustomValue?: boolean;
  /** Initially selected option value. */
  value?: string | null;
  labels?: Partial<NtComboboxLabels>;
  /** Called when a selection is made or cleared. */
  onSelect?: (item: NtComboboxItem | null) => void;
  onOpenChange?: (open: boolean) => void;
  onStateChange?: (state: NtComboboxState) => void;
}

export interface NtComboboxController extends NtDisposable {
  readonly input: HTMLInputElement;
  readonly isOpen: boolean;
  readonly state: NtComboboxState;
  /** Value of the selected option, or null. */
  readonly value: string | null;
  open(): void;
  close(): void;
  /** Replaces the options (static mode, or the result of your own loading). */
  setItems(items: readonly NtComboboxItem[]): void;
  /** Selects an option by value (null clears). */
  select(value: string | null): void;
}

/** Default combobox filter: case-insensitive "contains" on the label. */
export function ntFilterComboboxItems(
  items: readonly NtComboboxItem[],
  query: string,
  filter?: (item: NtComboboxItem, query: string) => boolean,
): NtComboboxItem[] {
  const needle = query.trim().toLocaleLowerCase();
  const match = filter ?? ((item: NtComboboxItem, q: string) => item.label.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()));
  if (!needle && !filter) return [...items];
  return items.filter((item) => match(item, query));
}

/**
 * ARIA 1.2 combobox with a listbox popup (editable, list autocomplete).
 * Focus stays in the input; the highlighted option is exposed through
 * aria-activedescendant. Keys: ArrowDown/ArrowUp open and move (wrapping),
 * Enter selects the highlighted option, Escape closes (a second Escape
 * clears the text), Tab closes and keeps the text. Options are created with
 * textContent only.
 */
export function ntCreateCombobox(options: NtComboboxOptions): NtComboboxController {
  const { input, listbox, toggle = null, filter, loadItems, allowCustomValue = false } = options;
  const minChars = options.minChars ?? 0;
  const debounce = options.debounce ?? 200;
  const labels: NtComboboxLabels = { ...NT_COMBOBOX_DEFAULT_LABELS, ...options.labels };
  const ownerDocument = input.ownerDocument;
  const ownerWindow = ownerDocument.defaultView ?? window;

  const root = input.closest<HTMLElement>('.nt-combobox') ?? input.parentElement ?? input;
  const listboxId = ntEnsureId(listbox, 'nt-combobox-list');
  const optionPrefix = ntCreateId('nt-combobox-option');

  const status = ownerDocument.createElement('div');
  status.className = 'nt-combobox__status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');

  const message = ownerDocument.createElement('div');
  message.className = 'nt-combobox__empty';
  message.hidden = true;
  message.setAttribute('aria-hidden', 'true');

  let items: readonly NtComboboxItem[] = options.items ?? [];
  let visible: NtComboboxItem[] = [];
  let selected: NtComboboxItem | null = null;
  let highlighted = -1;
  let isOpen = false;
  let state: NtComboboxState = 'idle';
  let debounceTimer = 0;
  let abort: AbortController | null = null;
  let destroyed = false;

  const labelElement = input.labels?.[0] ?? null;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', listboxId);
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('spellcheck', 'false');
  listbox.setAttribute('role', 'listbox');
  listbox.hidden = true;
  if (labelElement) listbox.setAttribute('aria-labelledby', ntEnsureId(labelElement, 'nt-combobox-label'));
  else if (input.getAttribute('aria-label')) listbox.setAttribute('aria-label', input.getAttribute('aria-label') ?? '');
  if (toggle) {
    toggle.setAttribute('tabindex', '-1');
    toggle.setAttribute('aria-controls', listboxId);
    toggle.setAttribute('aria-expanded', 'false');
  }
  listbox.after(message, status);

  function announce(text: string): void {
    status.textContent = '';
    // A changed node is announced reliably; the microtask separates the clear from the write.
    queueMicrotask(() => {
      if (!destroyed) status.textContent = text;
    });
  }

  function setState(next: NtComboboxState): void {
    if (state === next) return;
    state = next;
    if (next === 'idle') {
      delete root.dataset.state;
      listbox.removeAttribute('aria-busy');
    } else {
      root.dataset.state = next;
      if (next === 'loading') listbox.setAttribute('aria-busy', 'true');
      else listbox.removeAttribute('aria-busy');
    }
    options.onStateChange?.(next);
  }

  function showMessage(text: string | null): void {
    message.textContent = text ?? '';
    message.hidden = text === null || !isOpen;
  }

  function setHighlight(index: number): void {
    const nodes = listbox.querySelectorAll<HTMLElement>('[role="option"]');
    highlighted = index;
    nodes.forEach((node, position) => {
      if (position === index) node.dataset.highlighted = 'true';
      else delete node.dataset.highlighted;
    });
    const active = nodes[index];
    if (active) {
      input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView?.({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function renderOptions(): void {
    listbox.replaceChildren();
    visible.forEach((item, index) => {
      const node = ownerDocument.createElement('li');
      node.id = `${optionPrefix}-${index}`;
      node.className = 'nt-combobox__option';
      node.setAttribute('role', 'option');
      node.dataset.value = item.value;
      node.setAttribute('aria-selected', String(selected?.value === item.value));
      if (item.disabled) node.setAttribute('aria-disabled', 'true');
      if (item.description) {
        const body = ownerDocument.createElement('span');
        const label = ownerDocument.createElement('span');
        label.textContent = item.label;
        const description = ownerDocument.createElement('span');
        description.className = 'nt-combobox__option-description';
        description.textContent = item.description;
        body.append(label, description);
        node.append(body);
      } else {
        node.textContent = item.label;
      }
      listbox.append(node);
    });
  }

  function setOpen(next: boolean): void {
    if (isOpen === next) return;
    isOpen = next;
    input.setAttribute('aria-expanded', String(next));
    toggle?.setAttribute('aria-expanded', String(next));
    if (!next) {
      setHighlight(-1);
      message.hidden = true;
    }
    refreshVisibility();
    options.onOpenChange?.(next);
  }

  /** The listbox is shown only while it has options; messages stand in for an empty one. */
  function refreshVisibility(): void {
    listbox.hidden = !isOpen || visible.length === 0;
    if (!isOpen) message.hidden = true;
  }

  function present(query: string): void {
    visible = ntFilterComboboxItems(items, query, filter);
    renderOptions();
    if (!isOpen) return;
    refreshVisibility();
    if (visible.length === 0) {
      showMessage(labels.noResults);
      announce(labels.noResults);
      setHighlight(-1);
    } else {
      showMessage(null);
      announce(labels.results(visible.length));
      setHighlight(-1);
    }
  }

  async function load(query: string): Promise<void> {
    if (!loadItems) return;
    abort?.abort();
    const controller = new AbortController();
    abort = controller;
    setState('loading');
    showMessage(labels.loading);
    announce(labels.loading);
    try {
      const result = await loadItems(query, controller.signal);
      if (controller.signal.aborted || destroyed) return;
      items = result;
      setState('idle');
      visible = [...items];
      renderOptions();
      if (isOpen) {
        refreshVisibility();
        showMessage(visible.length === 0 ? labels.noResults : null);
        announce(visible.length === 0 ? labels.noResults : labels.results(visible.length));
      }
    } catch (error) {
      if (controller.signal.aborted || destroyed) return;
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setState('error');
      visible = [];
      renderOptions();
      refreshVisibility();
      showMessage(labels.error);
      announce(labels.error);
    }
  }

  function search(query: string): void {
    if (loadItems) {
      ownerWindow.clearTimeout(debounceTimer);
      if (query.length < minChars) {
        abort?.abort();
        setState('idle');
        setOpen(false);
        return;
      }
      setOpen(true);
      debounceTimer = ownerWindow.setTimeout(() => void load(query), debounce);
      return;
    }
    if (query.length < minChars) {
      setOpen(false);
      return;
    }
    setOpen(true);
    present(query);
  }

  function selectItem(item: NtComboboxItem | null, silent = false): void {
    selected = item;
    input.value = item?.label ?? '';
    if (item) input.dataset.ntValue = item.value;
    else delete input.dataset.ntValue;
    for (const node of listbox.querySelectorAll<HTMLElement>('[role="option"]')) {
      node.setAttribute('aria-selected', String(node.dataset.value === item?.value));
    }
    if (!silent) {
      input.dispatchEvent(new Event('change', { bubbles: true }));
      options.onSelect?.(item);
    }
  }

  function openFromKeyboard(initial: 'first' | 'last'): void {
    if (!isOpen) {
      const query = selected && input.value === selected.label ? '' : input.value;
      if (loadItems) {
        setOpen(true);
        void load(query);
      } else {
        setOpen(true);
        present(query);
      }
    }
    const enabled = visible.map((item, index) => (item.disabled ? -1 : index)).filter((index) => index >= 0);
    if (enabled.length === 0) return;
    const selectedIndex = visible.findIndex((item) => item.value === selected?.value);
    setHighlight(selectedIndex >= 0 ? selectedIndex : initial === 'first' ? enabled[0]! : enabled[enabled.length - 1]!);
  }

  function move(delta: 1 | -1): void {
    if (!isOpen || visible.length === 0) {
      openFromKeyboard(delta === 1 ? 'first' : 'last');
      return;
    }
    const enabled = visible.map((item, index) => (item.disabled ? -1 : index)).filter((index) => index >= 0);
    if (enabled.length === 0) return;
    const position = enabled.indexOf(highlighted);
    const next = position < 0 ? (delta === 1 ? 0 : enabled.length - 1) : (position + delta + enabled.length) % enabled.length;
    setHighlight(enabled[next]!);
  }

  const handleInput = () => {
    if (selected && input.value !== selected.label) {
      selected = null;
      delete input.dataset.ntValue;
      options.onSelect?.(null);
    }
    search(input.value);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.arrowDown) {
      event.preventDefault();
      if (event.altKey && !isOpen) openFromKeyboard('first');
      else move(1);
    } else if (event.key === NT_KEYS.arrowUp) {
      event.preventDefault();
      move(-1);
    } else if (event.key === NT_KEYS.enter) {
      if (isOpen && highlighted >= 0) {
        event.preventDefault();
        const item = visible[highlighted];
        if (item && !item.disabled) {
          selectItem(item);
          setOpen(false);
        }
      }
    } else if (event.key === NT_KEYS.escape) {
      if (isOpen) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      } else if (input.value) {
        event.preventDefault();
        input.value = '';
        selected = null;
        delete input.dataset.ntValue;
        options.onSelect?.(null);
      }
    } else if (event.key === NT_KEYS.tab) {
      setOpen(false);
    }
  };

  const handleBlur = () => {
    ownerWindow.clearTimeout(debounceTimer);
    setOpen(false);
    if (!allowCustomValue) input.value = selected?.label ?? '';
  };

  const handleListboxMouseDown = (event: MouseEvent) => {
    // Keep focus in the input while the pointer interacts with the list.
    event.preventDefault();
  };

  const handleListboxClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null;
    if (!target || target.getAttribute('aria-disabled') === 'true') return;
    const item = visible.find((candidate) => candidate.value === target.dataset.value);
    if (!item) return;
    selectItem(item);
    setOpen(false);
    input.focus({ preventScroll: true });
  };

  const handleListboxMove = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null;
    if (!target || target.getAttribute('aria-disabled') === 'true') return;
    const index = Array.from(listbox.querySelectorAll('[role="option"]')).indexOf(target);
    if (index !== highlighted) setHighlight(index);
  };

  const handleToggleMouseDown = (event: MouseEvent) => event.preventDefault();
  const handleToggleClick = () => {
    if (input.disabled) return;
    if (isOpen) {
      setOpen(false);
    } else {
      input.focus({ preventScroll: true });
      openFromKeyboard('first');
      setHighlight(-1);
    }
  };

  input.addEventListener('input', handleInput);
  input.addEventListener('keydown', handleKeyDown);
  input.addEventListener('blur', handleBlur);
  listbox.addEventListener('mousedown', handleListboxMouseDown);
  listbox.addEventListener('click', handleListboxClick);
  listbox.addEventListener('mousemove', handleListboxMove);
  toggle?.addEventListener('mousedown', handleToggleMouseDown);
  toggle?.addEventListener('click', handleToggleClick);

  if (options.value != null) {
    const initial = items.find((item) => item.value === options.value) ?? null;
    if (initial) selectItem(initial, true);
  }
  visible = [...items];
  renderOptions();

  return {
    input,
    get isOpen() {
      return isOpen;
    },
    get state() {
      return state;
    },
    get value() {
      return selected?.value ?? null;
    },
    open() {
      openFromKeyboard('first');
      setHighlight(-1);
    },
    close() {
      setOpen(false);
    },
    setItems(next) {
      items = next;
      present(input.value === selected?.label ? '' : input.value);
    },
    select(value) {
      const item = value === null ? null : items.find((candidate) => candidate.value === value) ?? null;
      selectItem(item, true);
    },
    destroy() {
      destroyed = true;
      ownerWindow.clearTimeout(debounceTimer);
      abort?.abort();
      input.removeEventListener('input', handleInput);
      input.removeEventListener('keydown', handleKeyDown);
      input.removeEventListener('blur', handleBlur);
      listbox.removeEventListener('mousedown', handleListboxMouseDown);
      listbox.removeEventListener('click', handleListboxClick);
      listbox.removeEventListener('mousemove', handleListboxMove);
      toggle?.removeEventListener('mousedown', handleToggleMouseDown);
      toggle?.removeEventListener('click', handleToggleClick);
      status.remove();
      message.remove();
      setOpen(false);
      input.removeAttribute('aria-activedescendant');
    },
  };
}
