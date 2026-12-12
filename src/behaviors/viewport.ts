/**
 * Viewport range contract shared with `src/styles/tokens/breakpoints.css`.
 *
 * Reusable components respond to their container; these helpers exist for
 * app-shell-level behavior (e.g. switching the sidebar to the mobile
 * navigation drawer) where viewport ranges are the correct signal.
 *
 * All values are rem-based so browser text scaling shifts the ranges the
 * same way the CSS media queries shift.
 */

/** Upper bounds of the named viewport ranges, in rem. */
export const NT_VIEWPORTS = Object.freeze({
  /** Small phone upper bound (480px at 16px root). */
  xs: 30,
  /** Large phone upper bound (640px). */
  sm: 40,
  /** Tablet upper bound (768px). */
  md: 48,
  /** The shell collapses its sidebar below this bound (1024px). */
  lg: 64,
  /** Wide desktop lower bound (1280px). */
  xl: 80,
} as const);

export type NtViewportName = keyof typeof NT_VIEWPORTS;

/**
 * Builds the canonical `max-width` media query for a named range bound.
 * Mirrors the literal queries used in production CSS.
 */
export function ntViewportQuery(name: NtViewportName): string {
  return `(max-width: ${NT_VIEWPORTS[name]}rem)`;
}

export interface NtViewportWatchOptions {
  /** Called immediately with the current match state and again on change. */
  onChange: (matches: boolean) => void;
}

/**
 * SSR-safe matchMedia subscription for a named viewport bound.
 * Returns a cleanup function; on the server it is a no-op that reports
 * `false` once so hydration produces the desktop-first markup.
 */
export function ntWatchViewport(
  name: NtViewportName,
  { onChange }: NtViewportWatchOptions,
): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    onChange(false);
    return () => {};
  }

  const query = window.matchMedia(ntViewportQuery(name));
  const listener = (event: MediaQueryListEvent) => onChange(event.matches);

  onChange(query.matches);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

/**
 * Height of the on-screen keyboard (or any other browser UI that covers the
 * bottom of the layout viewport), in px. Pure so it can be tested without a
 * browser: the visual viewport shrinks while the layout viewport does not.
 */
export function ntComputeKeyboardInset(layoutHeight: number, visualHeight: number, visualOffsetTop: number): number {
  const covered = layoutHeight - visualHeight - visualOffsetTop;
  return Number.isFinite(covered) && covered > 0 ? Math.round(covered) : 0;
}

/**
 * Publishes `--nt-keyboard-inset` on the document element so bottom sheets
 * and drawers can stay above the on-screen keyboard (iOS Safari does not
 * resize the layout viewport for it). Returns a cleanup function; without
 * `visualViewport` (SSR, old browsers) it does nothing.
 */
export function ntTrackKeyboardInset(doc: Document = document): () => void {
  const view = doc.defaultView;
  const visual = view?.visualViewport;
  if (!view || !visual) return () => {};
  const root = doc.documentElement;
  const update = () => {
    const inset = ntComputeKeyboardInset(view.innerHeight, visual.height, visual.offsetTop);
    if (inset > 0) root.style.setProperty('--nt-keyboard-inset', `${inset}px`);
    else root.style.removeProperty('--nt-keyboard-inset');
  };
  visual.addEventListener('resize', update);
  visual.addEventListener('scroll', update);
  update();
  return () => {
    visual.removeEventListener('resize', update);
    visual.removeEventListener('scroll', update);
    root.style.removeProperty('--nt-keyboard-inset');
  };
}
