import type { NtDisposable } from '../types/index.js';
import { ntCreateDialog, type NtDialogController } from './dialog.js';
import { NT_KEYS } from './keyboard.js';

export interface NtCommand {
  /** Stable id passed to `onRun`. Commands are data: nothing is ever evaluated. */
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  /** Section heading. Commands without a group share one unlabeled section. */
  readonly group?: string;
  /** Extra search terms. */
  readonly keywords?: readonly string[];
  /** Display-only shortcut text, for example "Ctrl+N". */
  readonly shortcut?: string;
  readonly disabled?: boolean;
}

export interface NtCommandPaletteLabels {
  empty: string;
  results: (count: number) => string;
  list: string;
}

export const NT_COMMAND_PALETTE_DEFAULT_LABELS: NtCommandPaletteLabels = {
  empty: 'No matching commands',
  results: (count) => (count === 1 ? '1 command available' : `${count} commands available`),
  list: 'Commands',
};

export interface NtCommandPaletteOptions {
  /** The `.nt-command-palette` element. Give it an `aria-label`. */
  dialog: HTMLElement;
  backdrop?: HTMLElement | null;
  input: HTMLInputElement;
  /** Container that receives the rendered results (the `.nt-command-palette__body`). */
  list: HTMLElement;
  commands: readonly NtCommand[];
  /** Called with the chosen command. Application code decides what it does. */
  onRun: (command: NtCommand) => void;
  trigger?: HTMLElement | null;
  /** Opens on Ctrl/Cmd+K from anywhere in the document. Default true. */
  globalShortcut?: boolean;
  labels?: Partial<NtCommandPaletteLabels>;
  onOpenChange?: (open: boolean) => void;
}

export interface NtCommandPaletteController extends NtDisposable {
  readonly isOpen: boolean;
  /** The id of the highlighted command, or null. */
  readonly activeId: string | null;
  open(): void;
  close(): void;
  setCommands(commands: readonly NtCommand[]): void;
}

/** Case-insensitive match on label, description, group and keywords; every query word must match. */
export function ntFilterCommands(commands: readonly NtCommand[], query: string): NtCommand[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...commands];
  return commands.filter((command) => {
    const haystack = [command.label, command.description ?? '', command.group ?? '', ...(command.keywords ?? [])].join(' ').toLocaleLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

/**
 * Command palette: a modal dialog (focus trap, inert background, stacked
 * Escape) holding an ARIA 1.2 combobox over a listbox. Focus stays in the
 * input; Up/Down move the highlight (`aria-activedescendant`, wrapping, skipping
 * disabled commands), Enter runs it and closes, Escape closes. Results are
 * built with text nodes only.
 */
export function ntCreateCommandPalette(options: NtCommandPaletteOptions): NtCommandPaletteController {
  const { dialog, backdrop = null, input, list, onRun, trigger = null, globalShortcut = true, onOpenChange } = options;
  const labels = { ...NT_COMMAND_PALETTE_DEFAULT_LABELS, ...options.labels };
  const doc = dialog.ownerDocument;
  let commands = [...options.commands];
  let results: NtCommand[] = [];
  let activeIndex = -1;
  const prefix = `nt-cp-${Math.random().toString(36).slice(2, 7)}`;

  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', labels.list);
  if (!list.id) list.id = `${prefix}-list`;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.autocomplete = 'off';

  const status = doc.createElement('div');
  status.className = 'nt-sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  dialog.append(status);

  const optionId = (index: number) => `${prefix}-opt-${index}`;
  const enabled = (command: NtCommand | undefined) => Boolean(command) && !command?.disabled;

  function setActive(index: number): void {
    activeIndex = index;
    const options = list.querySelectorAll<HTMLElement>('[role="option"]');
    options.forEach((option, position) => {
      const on = position === index;
      option.setAttribute('aria-selected', String(on));
      if (on) option.scrollIntoView?.({ block: 'nearest' });
    });
    if (index >= 0) input.setAttribute('aria-activedescendant', optionId(index));
    else input.removeAttribute('aria-activedescendant');
  }

  function render(): void {
    results = ntFilterCommands(commands, input.value);
    list.replaceChildren();
    let section: HTMLElement | null = null;
    let currentGroup: string | undefined | null = null;
    results.forEach((command, index) => {
      if (section === null || command.group !== currentGroup) {
        currentGroup = command.group;
        section = doc.createElement('div');
        section.className = 'nt-command-palette__section';
        section.setAttribute('role', 'group');
        if (command.group) {
          const label = doc.createElement('div');
          label.className = 'nt-command-palette__label';
          label.id = `${prefix}-group-${index}`;
          label.textContent = command.group;
          section.setAttribute('aria-labelledby', label.id);
          section.append(label);
        }
        list.append(section);
      }
      const option = doc.createElement('div');
      option.id = optionId(index);
      option.className = 'nt-command-palette__item' + (command.disabled ? ' nt-command-palette__item--disabled' : '');
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      if (command.disabled) option.setAttribute('aria-disabled', 'true');
      option.dataset.commandId = command.id;
      const main = doc.createElement('span');
      main.className = 'nt-command-palette__item-main';
      const title = doc.createElement('span');
      title.className = 'nt-command-palette__item-title';
      title.textContent = command.label;
      main.append(title);
      if (command.description) {
        const description = doc.createElement('span');
        description.className = 'nt-command-palette__item-description';
        description.textContent = command.description;
        main.append(description);
      }
      option.append(doc.createElement('span'), main);
      if (command.shortcut) {
        const shortcut = doc.createElement('kbd');
        shortcut.className = 'nt-command-palette__shortcut';
        shortcut.textContent = command.shortcut;
        option.append(shortcut);
      }
      section.append(option);
    });
    if (results.length === 0) {
      const empty = doc.createElement('div');
      empty.className = 'nt-command-palette__empty';
      empty.textContent = labels.empty;
      empty.setAttribute('aria-hidden', 'true');
      list.append(empty);
    }
    status.textContent = results.length === 0 ? labels.empty : labels.results(results.length);
    setActive(results.findIndex(enabled));
  }

  function move(direction: 1 | -1): void {
    if (!results.some(enabled)) return;
    let next = activeIndex;
    do next = (next + direction + results.length) % results.length;
    while (!enabled(results[next]));
    setActive(next);
  }

  function run(index: number): void {
    const command = results[index];
    if (!command || command.disabled) return;
    dialogController.close();
    onRun(command);
  }

  const dialogController: NtDialogController = ntCreateDialog({
    dialog,
    backdrop,
    trigger,
    modal: true,
    initialFocus: input,
    onOpen: () => {
      input.value = '';
      input.setAttribute('aria-expanded', 'true');
      render();
      onOpenChange?.(true);
    },
    onClose: () => {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      onOpenChange?.(false);
    },
  });

  const handleInput = () => render();
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.arrowDown) { event.preventDefault(); move(1); }
    else if (event.key === NT_KEYS.arrowUp) { event.preventDefault(); move(-1); }
    else if (event.key === NT_KEYS.home && event.ctrlKey) { event.preventDefault(); setActive(results.findIndex(enabled)); }
    else if (event.key === NT_KEYS.enter) { event.preventDefault(); run(activeIndex); }
  };
  const handleClick = (event: MouseEvent) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (!option) return;
    run(Array.from(list.querySelectorAll('[role="option"]')).indexOf(option));
  };
  const handleGlobal = (event: KeyboardEvent) => {
    if (!globalShortcut || event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialogController.isOpen) dialogController.close();
    else dialogController.open();
  };

  input.addEventListener('input', handleInput);
  input.addEventListener('keydown', handleKeyDown);
  list.addEventListener('click', handleClick);
  doc.addEventListener('keydown', handleGlobal);

  return {
    get isOpen() {
      return dialogController.isOpen;
    },
    get activeId() {
      return results[activeIndex]?.id ?? null;
    },
    open: () => dialogController.open(),
    close: () => dialogController.close(),
    setCommands(next) {
      commands = [...next];
      if (dialogController.isOpen) render();
    },
    destroy() {
      input.removeEventListener('input', handleInput);
      input.removeEventListener('keydown', handleKeyDown);
      list.removeEventListener('click', handleClick);
      doc.removeEventListener('keydown', handleGlobal);
      status.remove();
      dialogController.destroy();
    },
  };
}
