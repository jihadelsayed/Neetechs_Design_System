# Form components

Phase 9 completes the form set. Every component below ships with:

- all three themes (light, dark, high contrast) through semantic tokens;
- `--sm`, `--md` and `--lg` sizes;
- disabled, invalid and loading states;
- a `:focus-visible` ring and a reduced-motion block;
- right-to-left support through logical properties;
- an entry in the form gallery (`tests/pages/forms.html`), with axe, keyboard
  and snapshot tests in `tests/browser/forms.spec.mjs`.

Each component is CSS first. The behavior helpers are optional pure-TypeScript
modules with no framework imports, and each returns a controller with
`destroy()`.

| Component | CSS | Behavior |
| --- | --- | --- |
| Field | `components/field.css` | `ntConnectField` |
| Combobox / autocomplete | `components/combobox.css` | `ntCreateCombobox` |
| Slider | `components/slider.css` | `ntCreateSlider` |
| File upload / dropzone | `components/dropzone.css` | `ntCreateDropzone` |
| Date picker | `components/date-picker.css` | `ntCreateDatePicker` (uses `ntCreateCalendarGrid`) |
| Stepper | `components/stepper.css` | none (CSS only) |
| Accordion | `components/disclosure.css` | `ntCreateAccordion` |
| Split button | `components/split-button.css` | `ntCreateMenu` |

## Field

`.nt-field` moved to its own module, `components/field.css`.
`components/input.css` still includes it, so existing imports keep working.
New: `.nt-field--inline`, `--invalid` and `--disabled`. Help text stays
readable on a disabled field, because it explains why the control is off.

## Combobox

An ARIA 1.2 editable combobox with a listbox popup. Focus stays in the input;
the highlighted option is exposed through `aria-activedescendant`.

```html
<div class="nt-combobox">
  <div class="nt-combobox__control">
    <input class="nt-combobox__input" id="country" type="text">
    <button class="nt-combobox__toggle" type="button" aria-label="Show countries">…</button>
  </div>
  <ul class="nt-combobox__listbox" id="country-list" hidden></ul>
</div>
```

```ts
const combobox = ntCreateCombobox({
  input, listbox, toggle,
  items: [{ value: 'se', label: 'Sweden' }],
  // or: loadItems: (query, signal) => fetchCountries(query, signal)
  onSelect: (item) => {},
});
```

- **Keys:**
  - ArrowDown and ArrowUp open the list and move through it, wrapping and
    skipping disabled options.
  - Alt+ArrowDown opens it.
  - Enter selects the highlighted option and does not submit the form.
  - Escape closes the list; a second Escape clears the text.
  - Tab closes the list and keeps focus moving.
- **Selection:**
  - Editing the text clears the selection, so what is shown always matches
    `value`. With `allowCustomValue: false` (the default), text that is not
    an option is cleared when focus leaves.
  - Selecting fires a bubbling `change` event on the input and sets
    `data-nt-value`.
- **Loading:**
  - `loadItems` calls are debounced and the previous request is aborted.
  - While loading, the root has `data-state="loading"` and the listbox has
    `aria-busy`.
  - A failure shows `labels.error`, with no technical detail.
- **Announcements:** result counts, "no results", "loading" and errors go
  through a polite live region.
- **Safety:** option labels and descriptions are rendered as text, never HTML.
  The empty, loading and error text sits beside the listbox, so the listbox
  contains only options.

## Slider

A styled native `<input type="range">`: the keyboard, the slider role and form
submission are native. `ntCreateSlider` keeps `--nt-slider-fill`, the visible
`<output>` and an optional `aria-valuetext` in sync. The filled track runs from
the inline start, in RTL too. Targets are at least `--nt-target-size-compact`
tall.

## File upload

The native `<input type="file">` stays in the DOM and is the control; the
surface is its label. `ntCreateDropzone` adds drag and drop and a file list.
It keeps `input.files` in sync through `DataTransfer`, so a regular form
submission still carries the files.

- **Checks:** type (`accept` syntax), `maxSize` and `maxFiles`. Rejected files
  produce a `role="alert"` message, `aria-invalid` on the input and the
  `--invalid` modifier. These checks are feedback only: the server must check
  again.
- **Single-file inputs:** these replace the selection.
- **Remove buttons:** each is named ("Remove report.pdf"). After removal focus
  moves to the next remove button, else the input.
- **Disabled and loading zones:** both ignore drops. `setLoading(true)` marks
  the zone busy.

## Date picker

A text input plus a calendar popup; typing always works. The popup is a
non-modal dialog (`ntCreatePopover`) holding a grid driven by
`ntCreateCalendarGrid`.

- **Keys:** arrows move by day and week; Home and End move within the week;
  PageUp and PageDown change the month (with Shift, the year); Enter or Space
  picks; Escape closes and returns focus to the toggle.
- **Range:**
  - Dates outside `min` and `max` are disabled and skipped by the arrows.
  - Months with no selectable date cannot be entered, and the month buttons
    become `aria-disabled`.
- **Labels:** month, weekday and full-date labels come from `Intl` for the
  `locale` option (default: the document language), so Arabic fixtures render
  Arabic month names and numerals. The month buttons' chevrons mirror in RTL.
- **Typing:** a valid date selects; text that is not a date, or is outside the
  range, sets `aria-invalid`.
- **Formats:** the default format is `yyyy-mm-dd`. `format` and `parse`
  options replace it. `ntParseIsoDate`, `ntFormatIsoDate` and
  `ntBuildMonthGrid` are exported helpers.

`ntCreateCalendarGrid` now moves across the whole grid, so rows and columns
stay aligned when some dates are disabled. It also gained an `autoFocus`
option (default `true`, the previous behavior). Without disabled dates its
behavior is unchanged, except that ArrowDown on the last, partial row stays put
instead of jumping to the final date.

## Stepper

`.nt-stepper` is the standalone stepper. `.nt-step-indicator` (used by the
workflow pattern) is now the same component under its original name: its rules
moved into `components/stepper.css`, with identical styles, and
`.nt-step-indicator__*` remains a supported alias.

- **Markup:** an `<ol>` of `.nt-stepper__step`. The current step carries
  `aria-current="step"`.
- **State:** completed and error state must also appear in the step's text,
  for example a visually hidden "(completed)". The marker glyph is
  `aria-hidden`.
- **Modifiers:**
  - Sizes `--sm`, `--md`, `--lg`.
  - `--vertical`.
  - Step states `--completed`, `--error`, `--disabled`, `--loading`.
  - Optional `__description`, `__body` and `__link` (a link or button for
    steppers that navigate).

## Accordion

`.nt-accordion` groups `.nt-disclosure` items, which stay native
`<details>`/`<summary>`. `ntCreateAccordion({ root, mode })` adds:

- `mode: 'single'`: opening one item closes the others;
- Arrow Up and Down, Home and End movement between summaries, wrapping;
- items with `aria-disabled="true"` skipped and not opened by a click.

Without the helper the group is a stack of independent disclosures. A panel
marked `aria-busy="true"` renders dimmed while its content loads.

## Split button

Verified and fixed. It works with `ntCreateMenu` (the toggle opens a menu;
Escape returns focus to the toggle). Defects found and fixed:

- **Menu positioning:** the menu was `position: absolute` with no positioned
  parent, so it now anchors to `.nt-split-button` (`position: relative`).
- **Hidden menu:** `display: flex` overrode the `hidden` attribute, so the menu
  was always visible. `[hidden]` is now honored.
- **Rounded corners:** the main button rounded its physical left corners, which
  is wrong in RTL. It now rounds its inline-start corners.
- **Primary divider:** the primary variant's divider used `border-left-color`
  on a border of width 0, so it was never visible. The main button's inline-end
  border now carries it.

## Verification

- `tests/unit/form-components.test.mjs`: the pure helpers (filtering,
  slider fill, accept rules, file validation, sizes, dates, month grid).
- `tests/browser/forms.spec.mjs`: axe in five theme and direction combinations,
  keyboard behavior for every component, async and failure states, drag and
  drop, month navigation within a range, RTL checks, reduced motion, 320 px
  overflow and six visual snapshots.
