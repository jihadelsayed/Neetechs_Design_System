# Data components

Phase 10 adds the tree view and breadcrumb behaviors, an adaptive record mode
for the data grid, an error state, and reduced-motion coverage for the tables.
Everything works across the three themes and in RTL. The gallery is
`tests/pages/data.html`; tests are in `tests/browser/data.spec.mjs`.

| Component | CSS | Behavior |
| --- | --- | --- |
| Tree view | `components/tree.css` | `ntCreateTree` |
| Breadcrumb | `components/breadcrumb.css` | `ntCreateBreadcrumb`, `ntMarkCurrent` |
| Data grid | `components/data-grid.css` | `ntCreateDataGrid` (existing) |

## Tree view

```html
<ul class="nt-tree" aria-label="Files">
  <li role="treeitem" aria-expanded="true" aria-selected="false">
    <div class="nt-tree__row">
      <span class="nt-tree__toggle" aria-hidden="true"></span>
      <span class="nt-tree__label">Documents</span>
    </div>
    <ul role="group">
      <li role="treeitem" aria-selected="false">
        <div class="nt-tree__row"><span class="nt-tree__spacer" aria-hidden="true"></span><span class="nt-tree__label">Reports</span></div>
      </li>
    </ul>
  </li>
</ul>
```

`ntCreateTree({ root, onSelect, onToggle })` adds the WAI-ARIA tree pattern
with a roving tabindex:

- **Keys:** Up and Down move through visible items; Home and End jump to the
  first and last. The inline-end arrow expands a closed branch or enters an
  open one; the inline-start arrow collapses an open branch or moves to the
  parent. The arrows follow the reading direction, so they swap in RTL.
- **Selection:** Enter or a click selects; Space also toggles a branch. `*`
  expands the siblings. Typing a letter jumps to the next item starting with it.
- **States:** `aria-disabled="true"` items are visible but unreachable;
  `aria-busy="true"` shows a spinner (for lazily loaded branches: load the
  children, add them to the group, then remove `aria-busy`).
- **Sizes:** `.nt-tree--sm` and `.nt-tree--lg`; `.nt-tree--invalid`.
- **Focus:** the ring is drawn on the row, not around the nested items.

Labels are only read as text; the helper never inserts HTML.

## Breadcrumb

- `ntMarkCurrent(root, { path })` sets `aria-current="page"` on the link whose
  path equals the current path or is its parent on a segment boundary (longest
  match wins; "/" matches only "/") and clears it on the others. Links to other
  origins are ignored. Without `path` it uses the document's location.
- `ntCreateBreadcrumb({ root, maxItems, expandLabel })` marks the current page
  and, when a trail has more than `maxItems` (default 4) items, keeps the first
  and last two and collapses the middle behind an ellipsis button named by
  `expandLabel` (localize it). Activating the button restores the trail and
  moves focus into it.
- The navigation engine's `ntRenderNavBreadcrumb` continues to render trails
  from the configured menus; `ntCreateBreadcrumb` works on that markup too.

## Data grid

- **Adaptive record mode.** Put both the `.nt-data-grid__scroller` (table) and a
  `.nt-data-grid__record-list` in a `.nt-data-grid--adaptive`. Below 30rem of
  the grid's own width only the record list renders; above it only the table.
  `display: none` removes the hidden one from the accessibility tree, so one
  representation is exposed at a time. Give the record list `role="list"` with
  `role="listitem"` records, or use your own semantics. The grid's own width is
  used, not the viewport, so a grid in a narrow column adapts too. Verified at
  a 320 px viewport with no horizontal overflow.
- **States.** `__loading` (with `aria-busy="true"` on the grid), `__empty` and
  the new `__error` (use `role="alert"`, a short message and a retry button;
  never show technical detail). The error text uses `--nt-danger-text`.
- **Contrast fix.** Column headers used the muted text token on the muted
  surface (4.34:1). They now use `--nt-text-secondary`, and row headers
  (`tbody th`) use the primary text color.
- **Reduced motion.** Tables and the grid, including sort icons, drop their
  transitions under `prefers-reduced-motion: reduce`.

## Not included

Virtualized rows, column reordering and server-driven pagination are not part
of this phase. Applications supply data; the gallery fixtures are labeled
demonstration data.
