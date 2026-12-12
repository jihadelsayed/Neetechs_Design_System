import type { NtDisposable } from '../types/index.js';
import { ntCreateCalendarGrid, type NtCalendarGridController } from './calendar.js';
import { ntCreateId } from './ids.js';
import { NT_KEYS } from './keyboard.js';
import { ntCreatePopover } from './popover.js';

/** Calendar date without a time zone: a local `Date` at midnight. */
export type NtDatePickerDate = Date | string | null | undefined;

export interface NtDatePickerLabels {
  readonly chooseDate: string;
  readonly previousMonth: string;
  readonly nextMonth: string;
  /** Announced when the typed text is not a date. */
  readonly invalidDate: string;
}

export const NT_DATE_PICKER_DEFAULT_LABELS: NtDatePickerLabels = {
  chooseDate: 'Choose date',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  invalidDate: 'Enter a valid date',
};

/** Parses a strict `yyyy-mm-dd` string into a valid local date, or null. */
export function ntParseIsoDate(text: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((text ?? '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

/** Formats a date as `yyyy-mm-dd` using its local calendar fields. */
export function ntFormatIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toDate(value: NtDatePickerDate): Date | null {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  return ntParseIsoDate(value ?? null);
}

export function ntIsSameDate(a: Date | null, b: Date | null): boolean {
  return a !== null && b !== null && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * The six weeks (42 dates) shown for a month, starting on `weekStart`
 * (0 = Sunday … 6 = Saturday). Dates outside the month are included so the
 * grid never changes size.
 */
export function ntBuildMonthGrid(year: number, month: number, weekStart = 1): Date[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - weekStart + 7) % 7;
  const weeks: Date[][] = [];
  for (let week = 0; week < 6; week += 1) {
    const row: Date[] = [];
    for (let day = 0; day < 7; day += 1) row.push(new Date(year, month, 1 - offset + week * 7 + day));
    weeks.push(row);
  }
  return weeks;
}

export interface NtDatePickerOptions {
  /** Text input. Typing a date always works. */
  input: HTMLInputElement;
  /** Button that opens the calendar. */
  toggle: HTMLElement;
  /** The popup element. It becomes a non-modal dialog. */
  popup: HTMLElement;
  /** BCP 47 locale for month and weekday names. Default: the document language, else `en`. */
  locale?: string;
  /** First day of the week, 0 = Sunday … 6 = Saturday. Default: from the locale, else Monday. */
  weekStart?: number;
  min?: NtDatePickerDate;
  max?: NtDatePickerDate;
  /** Initial value. Default: the input's current text. */
  value?: NtDatePickerDate;
  /** Text for a date. Default `yyyy-mm-dd`. */
  format?: (date: Date) => string;
  /** Date for typed text, or null when it is not a date. Default: strict `yyyy-mm-dd`. */
  parse?: (text: string) => Date | null;
  labels?: Partial<NtDatePickerLabels>;
  onChange?: (date: Date | null) => void;
}

export interface NtDatePickerController extends NtDisposable {
  readonly input: HTMLInputElement;
  readonly value: Date | null;
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  setValue(value: NtDatePickerDate): void;
}

function localeWeekStart(locale: string): number {
  try {
    const info = (new Intl.Locale(locale) as unknown as { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } });
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (typeof firstDay === 'number') return firstDay % 7;
  } catch {
    // Unknown locale: fall back to Monday.
  }
  return 1;
}

const CHEVRON_PREVIOUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>';
const CHEVRON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>';

/**
 * Date picker: a text input plus a calendar popup built on
 * ntCreateCalendarGrid. Keys in the grid: arrows move by day and week,
 * Home/End move within the week, PageUp/PageDown change the month (with
 * Shift, the year), Enter or Space picks, Escape closes and returns focus.
 * Dates outside min/max are disabled and skipped by the arrows.
 */
export function ntCreateDatePicker(options: NtDatePickerOptions): NtDatePickerController {
  const { input, toggle, popup, onChange } = options;
  const ownerDocument = input.ownerDocument;
  const locale = options.locale ?? (ownerDocument.documentElement.lang || 'en');
  const weekStart = options.weekStart ?? localeWeekStart(locale);
  const labels: NtDatePickerLabels = { ...NT_DATE_PICKER_DEFAULT_LABELS, ...options.labels };
  const format = options.format ?? ntFormatIsoDate;
  const parse = options.parse ?? ntParseIsoDate;
  const min = toDate(options.min);
  const max = toDate(options.max);

  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long' });
  const dayFull = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const dayNumber = new Intl.NumberFormat(locale);

  let selected: Date | null = toDate(options.value) ?? parse(input.value);
  let viewYear = (selected ?? new Date()).getFullYear();
  let viewMonth = (selected ?? new Date()).getMonth();
  let grid: NtCalendarGridController | null = null;
  const titleId = ntCreateId('nt-date-picker-title');

  popup.setAttribute('aria-label', labels.chooseDate);
  toggle.setAttribute('aria-label', toggle.getAttribute('aria-label') ?? labels.chooseDate);

  const today = new Date();
  const outOfRange = (date: Date) => (min !== null && date < min) || (max !== null && date > max);

  const header = ownerDocument.createElement('div');
  header.className = 'nt-date-picker__header';
  const previous = ownerDocument.createElement('button');
  previous.type = 'button';
  previous.className = 'nt-date-picker__nav';
  previous.setAttribute('aria-label', labels.previousMonth);
  const rtl = ownerDocument.defaultView?.getComputedStyle(popup).direction === 'rtl';
  // Chevrons follow reading order: "previous" points toward the inline start.
  previous.innerHTML = rtl ? CHEVRON_NEXT : CHEVRON_PREVIOUS;
  const title = ownerDocument.createElement('h2');
  title.className = 'nt-date-picker__title';
  title.id = titleId;
  title.setAttribute('aria-live', 'polite');
  const next = ownerDocument.createElement('button');
  next.type = 'button';
  next.className = 'nt-date-picker__nav';
  next.setAttribute('aria-label', labels.nextMonth);
  next.innerHTML = rtl ? CHEVRON_PREVIOUS : CHEVRON_NEXT;
  header.append(previous, title, next);

  const gridElement = ownerDocument.createElement('div');
  gridElement.className = 'nt-date-picker__grid';
  gridElement.setAttribute('aria-labelledby', titleId);
  popup.replaceChildren(header, gridElement);

  function render(focusDate: Date | null): void {
    grid?.destroy();
    title.textContent = monthTitle.format(new Date(viewYear, viewMonth, 1));
    for (const [button, offset] of [[previous, -1], [next, 1]] as const) {
      const target = new Date(viewYear, viewMonth + offset, 1);
      if (monthSelectable(target.getFullYear(), target.getMonth())) button.removeAttribute('aria-disabled');
      else button.setAttribute('aria-disabled', 'true');
    }
    gridElement.replaceChildren();

    const headRow = ownerDocument.createElement('div');
    headRow.className = 'nt-date-picker__row';
    headRow.setAttribute('role', 'row');
    for (const date of ntBuildMonthGrid(viewYear, viewMonth, weekStart)[0]!) {
      const cell = ownerDocument.createElement('div');
      cell.className = 'nt-date-picker__weekday';
      cell.setAttribute('role', 'columnheader');
      cell.setAttribute('abbr', weekdayLong.format(date));
      cell.textContent = weekdayShort.format(date);
      headRow.append(cell);
    }
    gridElement.append(headRow);

    for (const week of ntBuildMonthGrid(viewYear, viewMonth, weekStart)) {
      const row = ownerDocument.createElement('div');
      row.className = 'nt-date-picker__row';
      row.setAttribute('role', 'row');
      for (const date of week) {
        const cell = ownerDocument.createElement('div');
        cell.className = 'nt-date-picker__day';
        cell.setAttribute('role', 'gridcell');
        cell.dataset.ntCalendarDate = ntFormatIsoDate(date);
        cell.setAttribute('aria-label', dayFull.format(date));
        cell.setAttribute('aria-selected', String(ntIsSameDate(date, selected)));
        cell.textContent = dayNumber.format(date.getDate());
        if (date.getMonth() !== viewMonth) cell.classList.add('nt-date-picker__day--outside');
        if (ntIsSameDate(date, today)) {
          cell.classList.add('nt-date-picker__day--today');
          cell.setAttribute('aria-current', 'date');
        }
        if (outOfRange(date)) cell.setAttribute('aria-disabled', 'true');
        row.append(cell);
      }
      gridElement.append(row);
    }

    grid = ntCreateCalendarGrid({
      root: gridElement,
      dateSelector: '[data-nt-calendar-date]',
      autoFocus: false,
      onSelect: (cell) => pick(ntParseIsoDate(cell.dataset.ntCalendarDate ?? '')),
    });
    // The grid role is set by ntCreateCalendarGrid; its focus target is chosen below.
    const target = focusDate ?? selected ?? new Date(viewYear, viewMonth, Math.min(today.getDate(), 28));
    const cell = gridElement.querySelector<HTMLElement>(`[data-nt-calendar-date="${ntFormatIsoDate(target)}"]`);
    const candidates = Array.from(gridElement.querySelectorAll<HTMLElement>('[data-nt-calendar-date]'));
    const usable = cell && cell.getAttribute('aria-disabled') !== 'true' ? cell : candidates.find((item) => item.getAttribute('aria-disabled') !== 'true' && !item.classList.contains('nt-date-picker__day--outside')) ?? null;
    candidates.forEach((item) => { item.tabIndex = item === usable ? 0 : -1; });
  }

  function focusCell(): void {
    gridElement.querySelector<HTMLElement>('[data-nt-calendar-date][tabindex="0"]')?.focus({ preventScroll: true });
  }

  function setSelected(date: Date | null, silent = false): void {
    selected = date;
    input.value = date ? format(date) : '';
    input.removeAttribute('aria-invalid');
    if (!silent) onChange?.(date);
  }

  function pick(date: Date | null): void {
    if (!date || outOfRange(date)) return;
    setSelected(date);
    popover.close();
    input.focus({ preventScroll: true });
  }

  /** True when some date in the month is inside min/max, so the month can be shown. */
  function monthSelectable(year: number, month: number): boolean {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    return (min === null || last >= min) && (max === null || first <= max);
  }

  function goTo(year: number, month: number, keep: Date | null): boolean {
    const base = new Date(year, month, 1);
    if (!monthSelectable(base.getFullYear(), base.getMonth())) return false;
    viewYear = base.getFullYear();
    viewMonth = base.getMonth();
    const day = keep ? Math.min(keep.getDate(), new Date(viewYear, viewMonth + 1, 0).getDate()) : 1;
    render(new Date(viewYear, viewMonth, day));
    return true;
  }

  const popover = ntCreatePopover({
    trigger: toggle,
    content: popup,
    focusOnOpen: false,
    onOpen: () => {
      const anchor = parse(input.value) ?? selected;
      selected = anchor && !outOfRange(anchor) ? anchor : selected;
      const base = anchor ?? new Date();
      viewYear = base.getFullYear();
      viewMonth = base.getMonth();
      render(anchor);
      focusCell();
    },
  });

  const handleNavClick = (event: MouseEvent) => {
    const button = event.target instanceof Element ? event.target.closest('.nt-date-picker__nav') : null;
    if (!button) return;
    const focused = gridElement.querySelector<HTMLElement>('[data-nt-calendar-date][tabindex="0"]');
    const current = ntParseIsoDate(focused?.dataset.ntCalendarDate ?? '');
    if (button.getAttribute('aria-disabled') === 'true') return;
    goTo(viewYear, viewMonth + (button === next ? 1 : -1), current);
  };

  const handlePopupKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.closest('[data-nt-calendar-date]')) return;
      event.preventDefault();
      const direction = event.key === 'PageDown' ? 1 : -1;
      const current = ntParseIsoDate(target.closest<HTMLElement>('[data-nt-calendar-date]')?.dataset.ntCalendarDate ?? '');
      if (goTo(viewYear + (event.shiftKey ? direction : 0), viewMonth + (event.shiftKey ? 0 : direction), current)) focusCell();
    } else if (event.key === NT_KEYS.enter || event.key === NT_KEYS.space) {
      const cell = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-nt-calendar-date]') : null;
      if (cell) {
        event.preventDefault();
        pick(ntParseIsoDate(cell.dataset.ntCalendarDate ?? ''));
      }
    }
  };

  const handleChange = () => {
    const text = input.value.trim();
    if (text === '') {
      setSelected(null);
      return;
    }
    const date = parse(text);
    if (!date || outOfRange(date)) {
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    setSelected(date);
  };

  const handleInputKeyDown = (event: KeyboardEvent) => {
    if (event.key === NT_KEYS.arrowDown && event.altKey && !popover.isOpen) {
      event.preventDefault();
      popover.open();
    }
  };

  popup.addEventListener('click', handleNavClick);
  popup.addEventListener('keydown', handlePopupKeyDown);
  input.addEventListener('change', handleChange);
  input.addEventListener('keydown', handleInputKeyDown);

  if (selected) input.value = format(selected);

  return {
    input,
    get value() {
      return selected;
    },
    get isOpen() {
      return popover.isOpen;
    },
    open() {
      popover.open();
    },
    close() {
      popover.close();
    },
    setValue(value) {
      setSelected(toDate(value), true);
    },
    destroy() {
      grid?.destroy();
      popup.removeEventListener('click', handleNavClick);
      popup.removeEventListener('keydown', handlePopupKeyDown);
      input.removeEventListener('change', handleChange);
      input.removeEventListener('keydown', handleInputKeyDown);
      popover.destroy();
    },
  };
}
