# Responsive, accessibility and RTL hardening

Phase 13 closes cross-cutting gaps. Fixtures: `tests/pages/resilience.html`
(Arabic, long labels, mixed bidirectional text); checks:
`tests/browser/resilience.spec.mjs` and `tests/browser/all-pages-a11y.spec.mjs`.

## Acceptance results

- **Axe: zero violations on every test page in LTR and RTL**
  (`all-pages-a11y.spec.mjs`, 19 pages × 2 directions, 1280 px, light theme;
  the per-feature specs also run dark and high-contrast).
- **Keyboard-only shell walkthrough**: Tab visits the skip link, sidebar, header and
  footer in DOM order, every stop shows a focus indicator, Shift+Tab walks back
  (LTR and RTL).
- **200% zoom**: at 1280 px with the root font size at 200% there is no
  horizontal overflow and no clipped button, input, badge or pagination button.
  The fixture also holds at 320 and 640 px with long Arabic labels.

## What changed

- **`--nt-text-muted` (light theme)** moved from `#64748b` to `#526077`. The old
  value was 4.34:1 on the muted surface and 3.6–4.3:1 on status tints, which
  failed in segmented controls, AI approval cards, content states and data-grid
  record terms. The new value is at least 4.5:1 on all of them and is still
  lighter than `--nt-text-secondary`. Dark and high-contrast already passed.
- **Calendar agenda "today"** uses `--nt-accent-text` instead of `--nt-accent`
  (3.24:1 on the surface).
- **`:focus-visible` (F-20)** on `resource-card`, `ai-approval-card`,
  `ai-proposal-card` and `day-slice`: the card itself (when it is a link or has
  `tabindex`) and its interactive rows (approval changes, proposal items, title
  links, day slots), with a forced-colors variant. `day-slice` also gained a
  reduced-motion block.
- **Pattern fixture**: the shell demo in `patterns.html` used a second `<main>`
  landmark inside the page's own; it is now a labeled region.

## Mobile drill-down navigation

`ntCreateDrillDown({ root, labels, onNavigate })` with `.nt-drilldown`
(`components/drilldown.css`). One list is visible at a time:

```html
<nav class="nt-drilldown" aria-label="Main">
  <div class="nt-drilldown__header"><button class="nt-drilldown__back" type="button" hidden></button><p class="nt-drilldown__title"></p></div>
  <div class="nt-drilldown__viewport">
    <ul class="nt-drilldown__panel">
      <li><a class="nt-drilldown__link" href="/home">Home</a></li>
      <li><button class="nt-drilldown__link nt-drilldown__branch" type="button">Billing</button>
        <ul><li><a class="nt-drilldown__link" href="/invoices">Invoices</a></li></ul></li>
    </ul>
  </div>
</nav>
```

- Nested lists are lifted into the viewport as sibling panels; branches get
  `aria-controls` and `aria-expanded`.
- Opening a branch shows its panel and focuses the first item; Back, or Escape,
  returns one level and puts focus on the branch that was opened. Escape stops
  propagating while a level is open, so it does not also close a drawer that
  holds the navigation. The title is a polite live region, so each level
  change is announced; pass `labels.back` and `labels.root` to localize.
- Targets are at least `--nt-target-size-primary`; chevrons use logical borders
  and mirror in RTL. Links stay real links: routing is the application's.

## Safe areas and the on-screen keyboard

Safe-area insets were already applied to drawers, dialogs, the mobile nav, dock,
FAB and footers. New: `ntTrackKeyboardInset()` publishes `--nt-keyboard-inset`
from the visual viewport (iOS Safari does not resize the layout viewport for
the keyboard); bottom drawers and the mobile dialog sheet sit above it and
limit their height to what remains. Call it once at application start; it
returns a cleanup function and does nothing without `visualViewport`.
`ntComputeKeyboardInset` is the pure calculation. Verified by setting the
property in a browser and by unit tests; **not** verified on a physical device
or an iOS keyboard.

## Arabic fixtures

`resilience.html` renders long Arabic labels, Latin identifiers and e-mail
addresses inside Arabic text, mirrored chevrons, tables with right-to-left
numerics marked `dir="ltr"`, cards and sheets. Earlier phases' galleries
(`forms`, `data`, `overlays`, `templates`) also run in RTL. Not every region of
every page has an Arabic fixture; the shell, header and sidebar pages are
exercised in RTL by their own specs.
