import type { NtDisposable } from '../types/index.js';

export interface NtSliderOptions {
  /** The native `<input type="range">` (class `nt-slider`). */
  input: HTMLInputElement;
  /** Element showing the current value, usually an `<output>`. */
  output?: HTMLElement | null;
  /** Visible text for a value. Default: the number as a string. */
  format?: (value: number) => string;
  /**
   * Text for assistive technology when the number alone is not meaningful
   * (for example "Medium" or "40 percent"). Default: no aria-valuetext.
   */
  valueText?: (value: number) => string;
  /** Called on every change, including while dragging. */
  onChange?: (value: number) => void;
}

export interface NtSliderController extends NtDisposable {
  readonly input: HTMLInputElement;
  readonly value: number;
  /** Sets the value (clamped and snapped by the browser) and refreshes the display. */
  setValue(value: number): void;
}

/** Percentage of the range covered at `value`, clamped to 0–100. */
export function ntSliderFillPercent(value: number, min: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || max <= min) return 0;
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
}

/**
 * Keeps a native range input's filled track (`--nt-slider-fill`), its visible
 * value and its optional aria-valuetext in sync. The input remains the
 * control: keyboard, pointer, form submission and the slider role are native.
 */
export function ntCreateSlider(options: NtSliderOptions): NtSliderController {
  const { input, output = null, format = (value: number) => String(value), valueText, onChange } = options;

  function numeric(): number {
    const value = Number(input.value);
    return Number.isFinite(value) ? value : 0;
  }

  function refresh(): void {
    const value = numeric();
    const min = input.min === '' ? 0 : Number(input.min);
    const max = input.max === '' ? 100 : Number(input.max);
    input.style.setProperty('--nt-slider-fill', `${ntSliderFillPercent(value, min, max)}%`);
    if (output) output.textContent = format(value);
    if (valueText) input.setAttribute('aria-valuetext', valueText(value));
  }

  const handleInput = () => {
    refresh();
    onChange?.(numeric());
  };

  input.addEventListener('input', handleInput);
  refresh();

  return {
    input,
    get value() {
      return numeric();
    },
    setValue(value) {
      input.value = String(value);
      refresh();
    },
    destroy() {
      input.removeEventListener('input', handleInput);
    },
  };
}
