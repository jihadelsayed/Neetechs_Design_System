import type { NtDisposable } from '../types/index.js';
import { ntCreateOverlay } from './overlay.js';

export type NtTooltipSide = 'top' | 'bottom';

export interface NtTooltipOptions {
  trigger: HTMLElement;
  content: HTMLElement;
  /** Delay before showing on hover, in ms. Focus shows immediately. Default 300. */
  showDelay?: number;
  /** Grace period when the pointer moves from trigger to tooltip, in ms. Default 120. */
  hideDelay?: number;
  /** Preferred side; flips when there is no room. Default `top`. */
  side?: NtTooltipSide;
}

export interface NtTooltipController extends NtDisposable {
  readonly isOpen: boolean;
  show(): void;
  hide(): void;
}

/**
 * Tooltip that meets WCAG 1.4.13: it appears on hover and on keyboard focus,
 * stays while the pointer is over the trigger or the tooltip itself
 * (hoverable), and Escape dismisses it without moving focus (dismissible).
 * While shown it is on the overlay stack, so Escape closes it before any
 * dialog or drawer underneath. The trigger is described by the tooltip
 * (`aria-describedby`); tooltips hold text only, never interactive content.
 */
export function ntCreateTooltip(options: NtTooltipOptions): NtTooltipController {
  const { trigger, content, showDelay = 300, hideDelay = 120, side = 'top' } = options;
  const doc = trigger.ownerDocument;
  const win = doc.defaultView;
  let isOpen = false;
  let timer = 0;

  if (!content.id) content.id = `nt-tooltip-${Math.random().toString(36).slice(2, 8)}`;
  content.setAttribute('role', 'tooltip');
  const described = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
  if (!described.includes(content.id)) trigger.setAttribute('aria-describedby', [...described, content.id].join(' '));

  const overlay = ntCreateOverlay(content, {
    closeOnEscape: true,
    closeOnOutsideClick: false,
    lockScroll: false,
    inertBackground: false,
    onClose: () => hide(),
  });

  function place(): void {
    content.dataset.side = side;
    // Measure without the entrance animation, which scales the box.
    content.style.animation = 'none';
    const box = content.getBoundingClientRect();
    if (side === 'top' && box.top < 0) content.dataset.side = 'bottom';
    else if (side === 'bottom' && box.bottom > (win?.innerHeight ?? 0)) content.dataset.side = 'top';
    // Keep it inside the viewport horizontally, with a small margin.
    const margin = 8;
    const width = win?.innerWidth ?? 0;
    content.style.removeProperty('--nt-tooltip-shift');
    const placed = content.getBoundingClientRect();
    let shift = 0;
    if (placed.left < margin) shift = margin - placed.left;
    else if (placed.right > width - margin) shift = width - margin - placed.right;
    if (shift !== 0) content.style.setProperty('--nt-tooltip-shift', `${shift}px`);
    content.style.removeProperty('animation');
  }

  function show(): void {
    win?.clearTimeout(timer);
    if (isOpen) return;
    isOpen = true;
    content.hidden = false;
    overlay.activate();
    place();
  }

  function hide(): void {
    win?.clearTimeout(timer);
    if (!isOpen) return;
    isOpen = false;
    overlay.deactivate();
    content.hidden = true;
  }

  const later = (action: () => void, delay: number) => {
    win?.clearTimeout(timer);
    timer = win?.setTimeout(action, delay) ?? 0;
  };
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    later(show, showDelay);
  };
  const onLeave = () => later(hide, hideDelay);
  const keep = () => win?.clearTimeout(timer);

  content.hidden = true;
  trigger.addEventListener('pointerenter', onEnter);
  trigger.addEventListener('pointerleave', onLeave);
  trigger.addEventListener('focus', show);
  trigger.addEventListener('blur', hide);
  content.addEventListener('pointerenter', keep);
  content.addEventListener('pointerleave', onLeave);

  return {
    get isOpen() {
      return isOpen;
    },
    show,
    hide,
    destroy() {
      hide();
      trigger.removeEventListener('pointerenter', onEnter);
      trigger.removeEventListener('pointerleave', onLeave);
      trigger.removeEventListener('focus', show);
      trigger.removeEventListener('blur', hide);
      content.removeEventListener('pointerenter', keep);
      content.removeEventListener('pointerleave', onLeave);
      overlay.destroy();
    },
  };
}
