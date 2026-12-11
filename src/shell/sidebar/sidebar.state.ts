import type { NtSidebarStateOptions, NtSidebarStateSnapshot } from './sidebar.types.js';

export interface NtSidebarState {
  get(): NtSidebarStateSnapshot;
  setCollapsed(collapsed: boolean): void;
  toggleCollapsed(): void;
  setAutoCollapsed(collapsed: boolean): void;
  /** Temporary expansion while collapsed; never persisted. */
  setPeek(peek: boolean): void;
  setOpen(open: boolean): void;
  /** Listener runs on every change. Returns an unsubscribe function. */
  subscribe(listener: (state: NtSidebarStateSnapshot) => void): () => void;
}

/**
 * Sidebar UI state for one instance. Only the collapse preference persists,
 * through the same storage adapters as appearance preferences, under a key
 * the caller makes unique per application and sidebar. Storage failures
 * only lose persistence.
 */
export function ntCreateSidebarState(options: NtSidebarStateOptions = {}): NtSidebarState {
  const { storage = null, storageKey = null } = options;
  const listeners = new Set<(state: NtSidebarStateSnapshot) => void>();
  let stored: boolean | null = null;
  if (storage && storageKey) {
    try {
      const value = storage.getItem(storageKey);
      if (value === '1') stored = true;
      else if (value === '0') stored = false;
    } catch {
      // Unavailable storage: fall back to the default.
    }
  }
  let collapsed = stored ?? options.defaultCollapsed ?? false;
  let autoCollapsed = false;
  let peek = false;
  let open = false;

  const snapshot = (): NtSidebarStateSnapshot => ({ collapsed, autoCollapsed, peek, open, rail: (collapsed || autoCollapsed) && !peek });
  const emit = (): void => {
    const state = snapshot();
    for (const listener of [...listeners]) listener(state);
  };

  return {
    get: snapshot,
    setCollapsed(next) {
      if (next === collapsed && !peek) return;
      collapsed = next;
      peek = false;
      if (storage && storageKey) {
        try {
          storage.setItem(storageKey, collapsed ? '1' : '0');
        } catch {
          // The visible state is already set.
        }
      }
      emit();
    },
    toggleCollapsed() {
      // While the rail is forced by the viewport, the control expands temporarily instead.
      if (autoCollapsed && !collapsed) this.setPeek(!peek);
      else this.setCollapsed(!(collapsed && !peek));
    },
    setAutoCollapsed(next) {
      if (next === autoCollapsed) return;
      autoCollapsed = next;
      if (!next) peek = false;
      emit();
    },
    setPeek(next) {
      if (next === peek) return;
      peek = next;
      emit();
    },
    setOpen(next) {
      if (next === open) return;
      open = next;
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
