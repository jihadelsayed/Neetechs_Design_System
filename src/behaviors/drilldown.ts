import type { NtDisposable } from '../types/index.js';
import { NT_KEYS } from './keyboard.js';

export interface NtDrillDownLabels {
  /** Accessible name of the back button. */
  back: string;
  /** Title shown (and announced) at the top level. Default: the nav's aria-label. */
  root: string;
}

export const NT_DRILLDOWN_DEFAULT_LABELS: NtDrillDownLabels = { back: 'Back', root: '' };

export interface NtDrillDownOptions {
  /** The `.nt-drilldown` element. */
  root: HTMLElement;
  labels?: Partial<NtDrillDownLabels>;
  /** Called after the visible panel changes. */
  onNavigate?: (title: string, depth: number) => void;
}

export interface NtDrillDownController extends NtDisposable {
  readonly root: HTMLElement;
  /** 0 at the top level. */
  readonly depth: number;
  /** Title of the visible panel. */
  readonly title: string;
  back(): void;
  /** Returns to the top level. */
  reset(): void;
  open(branch: HTMLElement): void;
}

/**
 * Mobile drill-down navigation: one list is visible at a time. A branch is a
 * `button.nt-drilldown__branch` followed by a nested `ul`; the nested lists
 * are lifted into the viewport as sibling panels. Opening a branch shows its
 * panel and moves focus to the first item; Back (or Escape) returns to the
 * parent and puts focus back on the branch that was opened. The title region
 * is a polite live region, so each change is announced. Links are ordinary
 * links, so the application's router or browser handles them.
 */
export function ntCreateDrillDown(options: NtDrillDownOptions): NtDrillDownController {
  const { root, onNavigate } = options;
  const labels = { ...NT_DRILLDOWN_DEFAULT_LABELS, ...options.labels };
  const doc = root.ownerDocument;
  const viewport = root.querySelector<HTMLElement>('.nt-drilldown__viewport');
  const titleEl = root.querySelector<HTMLElement>('.nt-drilldown__title');
  const backButton = root.querySelector<HTMLButtonElement>('.nt-drilldown__back');
  const rootPanel = viewport?.querySelector<HTMLElement>(':scope > .nt-drilldown__panel') ?? null;
  if (!viewport || !titleEl || !backButton || !rootPanel) {
    throw new Error('ntCreateDrillDown needs .nt-drilldown__viewport, __title, __back and a root __panel.');
  }

  const rootTitle = labels.root || root.getAttribute('aria-label') || '';
  const prefix = `nt-dd-${Math.random().toString(36).slice(2, 7)}`;
  let counter = 0;
  const branchOf = new Map<HTMLElement, HTMLElement>(); // panel -> the button that opened it
  const stack: HTMLElement[] = [rootPanel];

  // Lift nested lists into the viewport as sibling panels.
  const lift = (panel: HTMLElement): void => {
    for (const branch of Array.from(panel.querySelectorAll<HTMLElement>(':scope > li > .nt-drilldown__branch'))) {
      const nested = branch.parentElement?.querySelector<HTMLElement>(':scope > ul');
      if (!nested) continue;
      counter += 1;
      nested.id = nested.id || `${prefix}-${counter}`;
      nested.classList.add('nt-drilldown__panel');
      nested.hidden = true;
      nested.setAttribute('aria-label', (branch.textContent ?? '').trim());
      branch.setAttribute('aria-controls', nested.id);
      branch.setAttribute('aria-expanded', 'false');
      branchOf.set(nested, branch);
      viewport.append(nested);
      lift(nested);
    }
  };
  lift(rootPanel);

  const current = () => stack[stack.length - 1] as HTMLElement;
  const titleOf = (panel: HTMLElement) => (panel === rootPanel ? rootTitle : panel.getAttribute('aria-label') ?? '');

  function render(focusTarget: HTMLElement | null): void {
    for (const panel of viewport!.querySelectorAll<HTMLElement>('.nt-drilldown__panel')) panel.hidden = panel !== current();
    for (const [panel, branch] of branchOf) branch.setAttribute('aria-expanded', String(stack.includes(panel)));
    const title = titleOf(current());
    titleEl!.textContent = title;
    backButton!.hidden = stack.length === 1;
    root.dataset.depth = String(stack.length - 1);
    focusTarget?.focus({ preventScroll: true });
    onNavigate?.(title, stack.length - 1);
  }

  function open(branch: HTMLElement): void {
    const id = branch.getAttribute('aria-controls');
    const panel = id ? doc.getElementById(id) : null;
    if (!panel || !branchOf.has(panel) || panel === current()) return;
    stack.push(panel);
    render(panel.querySelector<HTMLElement>('a[href], button:not([disabled])'));
  }

  function back(): void {
    if (stack.length === 1) return;
    const left = stack.pop() as HTMLElement;
    render(branchOf.get(left) ?? null);
  }

  function reset(): void {
    stack.length = 1;
    render(null);
  }

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const branch = target.closest<HTMLElement>('.nt-drilldown__branch');
    if (branch && root.contains(branch)) open(branch);
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== NT_KEYS.escape || stack.length === 1) return;
    // Going up a level must not also close a drawer that holds the navigation.
    event.preventDefault();
    event.stopPropagation();
    back();
  };

  root.addEventListener('click', handleClick);
  root.addEventListener('keydown', handleKeyDown);
  backButton.addEventListener('click', back);
  backButton.setAttribute('aria-label', labels.back);
  titleEl.setAttribute('aria-live', 'polite');
  render(null);

  return {
    root,
    get depth() {
      return stack.length - 1;
    },
    get title() {
      return titleOf(current());
    },
    back,
    reset,
    open,
    destroy() {
      root.removeEventListener('click', handleClick);
      root.removeEventListener('keydown', handleKeyDown);
      backButton.removeEventListener('click', back);
    },
  };
}
