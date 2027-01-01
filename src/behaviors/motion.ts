import type { NtDisposable } from '../types/index.js';

/* -------------------------------------------------------------------------- */
/* Motion behaviors: state machines and pointer helpers for the CSS patterns   */
/* in styles/animations/patterns.css. Motion never decides an outcome: every   */
/* success, failure or confirmation below comes from real input or a promise.  */
/* -------------------------------------------------------------------------- */

export type NtMotionLevel = 'full' | 'reduced';

/** Effective motion level: the appearance attribute wins over the OS setting. */
export function ntGetMotionLevel(element: Element = document.documentElement): NtMotionLevel {
  const doc = element.ownerDocument;
  const attribute = doc.documentElement.getAttribute('data-nt-motion');
  if (attribute === 'reduced') return 'reduced';
  if (attribute === 'full') return 'full';
  const win = doc.defaultView;
  return win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'reduced' : 'full';
}

function finePointerAvailable(win: Window | null): boolean {
  return win?.matchMedia?.('(hover: hover) and (pointer: fine)').matches === true;
}

/* -------------------------------------------------------------------------- */
/* Hold to confirm                                                             */
/* -------------------------------------------------------------------------- */

export type NtHoldState = 'idle' | 'holding' | 'confirmed' | 'cancelled';

export interface NtHoldToConfirmOptions {
  element: HTMLElement;
  /** Hold time in ms. Clamped to 400-5000 so it is neither accidental nor tedious. */
  duration?: number;
  /** Fires from a timer started on press, never from a transition event. */
  onConfirm(): void;
  onCancel?(): void;
  /**
   * Activation without a hold (screen reader, switch control, a plain click).
   * Hold-to-confirm is a convenience, never the only path: the app shows its
   * own explicit confirmation here. The component never confirms by itself.
   */
  onAlternate(): void;
  onStateChange?(state: NtHoldState): void;
}

export interface NtHoldToConfirmController extends NtDisposable {
  readonly element: HTMLElement;
  readonly state: NtHoldState;
}

export function ntCreateHoldToConfirm(options: NtHoldToConfirmOptions): NtHoldToConfirmController {
  const { element, onConfirm, onCancel, onAlternate, onStateChange } = options;
  const duration = Math.min(5000, Math.max(400, options.duration ?? 1200));
  const win = element.ownerDocument.defaultView;
  let state: NtHoldState = 'idle';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pointerId: number | null = null;
  let keyHeld = false;
  let heldThisGesture = false;
  let destroyed = false;

  element.style.setProperty('--nt-hold-duration', `${duration}ms`);
  element.setAttribute('data-nt-hold', 'idle');
  element.style.touchAction = 'none';

  const set = (next: NtHoldState): void => {
    if (state === next) return;
    state = next;
    element.setAttribute('data-nt-hold', next);
    onStateChange?.(next);
  };

  const clear = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  const start = (): void => {
    if (state === 'holding' || destroyed) return;
    heldThisGesture = true;
    set('holding');
    timer = setTimeout(() => {
      timer = undefined;
      if (state !== 'holding') return;
      set('confirmed');
      onConfirm();
      // Confirmed is a brief acknowledgement; the app decides what happens next.
      win?.setTimeout(() => {
        if (!destroyed && state === 'confirmed') set('idle');
      }, 400);
    }, duration);
  };

  const cancel = (): void => {
    if (state !== 'holding') return;
    clear();
    set('cancelled');
    onCancel?.();
    // Re-enter idle on the next frame so the fast snap-back transition plays.
    win?.requestAnimationFrame(() => {
      if (!destroyed && state === 'cancelled') set('idle');
    });
  };

  const inside = (event: PointerEvent): boolean => {
    const rect = element.getBoundingClientRect();
    return event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || (element as HTMLButtonElement).disabled) return;
    pointerId = event.pointerId;
    element.setPointerCapture?.(event.pointerId);
    start();
  };
  const onPointerMove = (event: PointerEvent): void => {
    // Touch capture means pointerleave never fires: test the box ourselves.
    if (event.pointerId === pointerId && !inside(event)) cancel();
  };
  const onPointerEnd = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    cancel();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat || keyHeld) return;
    keyHeld = true;
    start();
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    keyHeld = false;
    cancel();
  };
  const onBlur = (): void => {
    keyHeld = false;
    cancel();
  };
  const onClick = (event: MouseEvent): void => {
    // A click that did not come from a hold: assistive technology or a tap.
    if (heldThisGesture) {
      heldThisGesture = false;
      return;
    }
    event.preventDefault();
    onAlternate();
  };
  const onContextMenu = (event: Event): void => {
    if (state === 'holding') event.preventDefault();
  };

  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerup', onPointerEnd);
  element.addEventListener('pointercancel', onPointerEnd);
  element.addEventListener('keydown', onKeyDown);
  element.addEventListener('keyup', onKeyUp);
  element.addEventListener('blur', onBlur);
  element.addEventListener('click', onClick);
  element.addEventListener('contextmenu', onContextMenu);

  return {
    element,
    get state() {
      return state;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clear();
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerEnd);
      element.removeEventListener('pointercancel', onPointerEnd);
      element.removeEventListener('keydown', onKeyDown);
      element.removeEventListener('keyup', onKeyUp);
      element.removeEventListener('blur', onBlur);
      element.removeEventListener('click', onClick);
      element.removeEventListener('contextmenu', onContextMenu);
      element.removeAttribute('data-nt-hold');
      element.style.removeProperty('--nt-hold-duration');
      element.style.removeProperty('touch-action');
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Button-to-progress action state                                             */
/* -------------------------------------------------------------------------- */

export type NtActionState = 'idle' | 'pending' | 'success' | 'error' | 'cancelled';

export interface NtActionButtonOptions {
  element: HTMLElement;
  /** How long success/error/cancelled stay visible before returning to idle. */
  settleMs?: number;
  onStateChange?(state: NtActionState): void;
}

export interface NtActionRunContext {
  /** Report real progress 0-1, or null when the amount is unknown. */
  progress(value: number | null): void;
  readonly signal: AbortSignal;
}

export interface NtActionButtonController extends NtDisposable {
  readonly element: HTMLElement;
  readonly state: NtActionState;
  /**
   * Runs `task`. The button is pending until the promise settles; it shows
   * success only after a resolved promise and error only after a rejection.
   * Returns the task result, or `undefined` if it failed or was cancelled.
   */
  run<T>(task: (context: NtActionRunContext) => Promise<T>): Promise<T | undefined>;
  cancel(): void;
}

export function ntCreateActionButton(options: NtActionButtonOptions): NtActionButtonController {
  const { element, onStateChange } = options;
  const settleMs = options.settleMs ?? 1400;
  const win = element.ownerDocument.defaultView;
  let state: NtActionState = 'idle';
  let controller: AbortController | null = null;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;

  element.setAttribute('data-nt-action', 'idle');

  const set = (next: NtActionState): void => {
    state = next;
    element.setAttribute('data-nt-action', next);
    if (next === 'pending') element.setAttribute('aria-busy', 'true');
    else element.removeAttribute('aria-busy');
    onStateChange?.(next);
  };

  const setProgress = (value: number | null): void => {
    if (value === null || !Number.isFinite(value)) {
      element.removeAttribute('data-nt-progress');
      element.style.removeProperty('--nt-action-progress');
      return;
    }
    const clamped = Math.min(1, Math.max(0, value));
    element.setAttribute('data-nt-progress', 'determinate');
    element.style.setProperty('--nt-action-progress', String(clamped));
  };

  const settle = (next: Exclude<NtActionState, 'idle' | 'pending'>): void => {
    setProgress(null);
    set(next);
    settleTimer = win?.setTimeout(() => {
      if (!destroyed && state === next) set('idle');
    }, settleMs);
  };

  return {
    element,
    get state() {
      return state;
    },
    async run<T>(task: (context: NtActionRunContext) => Promise<T>): Promise<T | undefined> {
      if (state === 'pending' || destroyed) return undefined;
      if (settleTimer !== undefined) clearTimeout(settleTimer);
      const own = new AbortController();
      controller = own;
      setProgress(null);
      set('pending');
      try {
        const result = await task({
          progress: (value) => {
            if (controller === own && state === 'pending') setProgress(value);
          },
          signal: own.signal,
        });
        if (destroyed || controller !== own) return undefined;
        if (own.signal.aborted) {
          settle('cancelled');
          return undefined;
        }
        settle('success');
        return result;
      } catch {
        if (destroyed || controller !== own) return undefined;
        settle(own.signal.aborted ? 'cancelled' : 'error');
        return undefined;
      } finally {
        if (controller === own) controller = null;
      }
    },
    cancel() {
      controller?.abort();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.abort();
      if (settleTimer !== undefined) clearTimeout(settleTimer);
      element.removeAttribute('data-nt-action');
      element.removeAttribute('data-nt-progress');
      element.removeAttribute('aria-busy');
      element.style.removeProperty('--nt-action-progress');
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Magnetic button and velocity-aware tilt (fine pointers, full motion only)   */
/* -------------------------------------------------------------------------- */

export interface NtMagneticOptions {
  element: HTMLElement;
  /** Fraction of the pointer offset the element follows. Clamped to 0-0.4. */
  strength?: number;
  /** Extra pixels around the element that still attract. */
  radius?: number;
  /** Hard cap on displacement in px. */
  maxOffset?: number;
}

export interface NtMotionPointerController extends NtDisposable {
  readonly element: HTMLElement;
  /** False when the effect is inert (touch, reduced motion). */
  readonly active: boolean;
}

function createPointerEffect(
  element: HTMLElement,
  apply: (event: PointerEvent, rect: DOMRect) => string,
  rest: () => string,
  radius: number,
): NtMotionPointerController {
  const doc = element.ownerDocument;
  const win = doc.defaultView;
  let frame = 0;
  let pending: PointerEvent | null = null;
  let engaged = false;
  let destroyed = false;

  const write = (transform: string): void => {
    element.style.transform = transform;
  };

  const flush = (): void => {
    frame = 0;
    const event = pending;
    pending = null;
    if (!event || destroyed) return;
    const rect = element.getBoundingClientRect();
    const near = event.clientX >= rect.left - radius && event.clientX <= rect.right + radius
      && event.clientY >= rect.top - radius && event.clientY <= rect.bottom + radius;
    if (!near) {
      if (engaged) release();
      return;
    }
    if (!engaged) {
      engaged = true;
      element.setAttribute('data-nt-pointer-fx', 'tracking');
    }
    write(apply(event, rect));
  };

  const release = (): void => {
    engaged = false;
    element.setAttribute('data-nt-pointer-fx', 'rest');
    write(rest());
  };

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    pending = event;
    if (!frame && win) frame = win.requestAnimationFrame(flush);
  };

  const enabled = finePointerAvailable(win) && ntGetMotionLevel(element) === 'full';
  if (enabled) doc.addEventListener('pointermove', onMove, { passive: true });

  return {
    element,
    active: enabled,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (frame && win) win.cancelAnimationFrame(frame);
      doc.removeEventListener('pointermove', onMove);
      element.removeAttribute('data-nt-pointer-fx');
      element.style.removeProperty('transform');
    },
  };
}

export function ntCreateMagnetic(options: NtMagneticOptions): NtMotionPointerController {
  const { element } = options;
  const strength = Math.min(0.4, Math.max(0, options.strength ?? 0.25));
  const maxOffset = options.maxOffset ?? 10;
  const clamp = (v: number): number => Math.min(maxOffset, Math.max(-maxOffset, v));
  return createPointerEffect(
    element,
    (event, rect) => {
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      return `translate(${clamp(dx * strength).toFixed(2)}px, ${clamp(dy * strength).toFixed(2)}px)`;
    },
    () => 'translate(0px, 0px)',
    options.radius ?? 24,
  );
}

export interface NtTiltOptions {
  element: HTMLElement;
  /** Maximum tilt in degrees. Clamped to 2-12. */
  maxDegrees?: number;
}

/** Tilt grows with how fast the pointer moves over the element, and is bounded. */
export function ntCreateTilt(options: NtTiltOptions): NtMotionPointerController {
  const { element } = options;
  const max = Math.min(12, Math.max(2, options.maxDegrees ?? 6));
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  const bound = (v: number): number => Math.min(max, Math.max(-max, v));
  return createPointerEffect(
    element,
    (event, rect) => {
      const now = event.timeStamp;
      const dt = Math.max(1, now - lastT);
      const speed = lastT === 0 ? 0 : Math.min(1, Math.hypot(event.clientX - lastX, event.clientY - lastY) / dt / 1.5);
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = now;
      const nx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const ny = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const gain = 0.4 + 0.6 * speed;
      return `perspective(600px) rotateX(${bound(-ny * max * gain).toFixed(2)}deg) rotateY(${bound(nx * max * gain).toFixed(2)}deg)`;
    },
    () => {
      lastT = 0;
      return 'perspective(600px) rotateX(0deg) rotateY(0deg)';
    },
    0,
  );
}

/* -------------------------------------------------------------------------- */
/* Origin-aware overlays                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Writes `--nt-origin-x` / `--nt-origin-y` on the overlay (px relative to its
 * own box) so it grows from the trigger. Call when opening and after repositioning.
 */
export function ntSetOverlayOrigin(overlay: HTMLElement, trigger: Element): void {
  const o = overlay.getBoundingClientRect();
  const t = trigger.getBoundingClientRect();
  const x = Math.min(Math.max(t.left + t.width / 2 - o.left, 0), o.width);
  const y = Math.min(Math.max(t.top + t.height / 2 - o.top, 0), o.height);
  overlay.style.setProperty('--nt-origin-x', `${Math.round(x)}px`);
  overlay.style.setProperty('--nt-origin-y', `${Math.round(y)}px`);
}

/* -------------------------------------------------------------------------- */
/* Skeleton to content handoff, search expand                                  */
/* -------------------------------------------------------------------------- */

/**
 * Marks `container` as loaded after real content is in place. The skeleton is
 * hidden and the content fades in by CSS; heights never change because the
 * skeleton and content share the container's grid cell.
 */
export function ntHandoffSkeleton(container: HTMLElement, loaded: boolean): void {
  container.setAttribute('data-nt-loaded', loaded ? 'true' : 'false');
  container.setAttribute('aria-busy', loaded ? 'false' : 'true');
}

export interface NtSearchExpandOptions {
  container: HTMLElement;
  input: HTMLInputElement;
  trigger: HTMLElement;
}

export interface NtSearchExpandController extends NtDisposable {
  readonly expanded: boolean;
  expand(): void;
  collapse(): void;
}

export function ntCreateSearchExpand(options: NtSearchExpandOptions): NtSearchExpandController {
  const { container, input, trigger } = options;
  let expanded = false;

  const set = (value: boolean, focus: boolean): void => {
    expanded = value;
    container.setAttribute('data-nt-expanded', String(value));
    trigger.setAttribute('aria-expanded', String(value));
    if (!value) return;
    if (focus) input.focus({ preventScroll: true });
  };
  const collapse = (): void => {
    if (!expanded) return;
    set(false, false);
    trigger.focus({ preventScroll: true });
  };
  const onTrigger = (): void => (expanded ? collapse() : set(true, true));
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && expanded) {
      event.stopPropagation();
      if (input.value !== '') input.value = '';
      else collapse();
    }
  };
  const onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (expanded && input.value === '' && !(next && container.contains(next))) set(false, false);
  };

  set(false, false);
  trigger.addEventListener('click', onTrigger);
  container.addEventListener('keydown', onKeyDown);
  container.addEventListener('focusout', onFocusOut);

  return {
    get expanded() {
      return expanded;
    },
    expand: () => set(true, true),
    collapse,
    destroy() {
      trigger.removeEventListener('click', onTrigger);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('focusout', onFocusOut);
      container.removeAttribute('data-nt-expanded');
    },
  };
}
