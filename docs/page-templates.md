# Page templates

Seven standard page compositions, built from existing parts and held together
by `patterns/page-templates.css` (`.nt-template`). The CSS adds only layout
glue between regions; the content parts (page header, toolbar, table or data
grid, forms, settings layout, empty state, stats, records) keep their own
styles. The gallery is `tests/pages/templates.html`: every template is in it,
passes axe in light, dark and high-contrast, in LTR and RTL, and is checked for
horizontal overflow at 320, 768 and 1440 px.

Templates reflow from **their own container width** (`container-type:
inline-size`), not the viewport, so the same markup works in the app shell, a
drawer or a narrow column. The shell's `.nt-content-frame` supplies page
padding; one `<h1>` identifies the page (the application shell or page chrome
owns it; templates start at `<h2>` when embedded in a page that has one).

## Regions

| Class | Purpose |
| --- | --- |
| `.nt-template` | Root: vertical rhythm, container query context. |
| `__header` | Page header (`.nt-page-header`). |
| `__toolbar` | Search, filters, bulk actions (`.nt-page-toolbar`). |
| `__body` | Grid for main plus aside. `--aside` puts the aside at the inline end, `--aside-start` at the inline start, from 64rem. Narrower: stacked. |
| `__main`, `__aside` | Content columns. `__aside--sticky` (detail) sticks from 64rem. |
| `__panel`, `__panel-title`, `__panel--wide` | A surface for one block; wide panels span two columns from 48rem. |
| `__grid` | Auto-fitting grid (18rem columns) for stats and panels. |
| `__footer` | Pagination, or sticky form actions. |

The aside sits at the inline end, so it mirrors in RTL without extra rules.

## Recipes

| Template | Modifier | Composition |
| --- | --- | --- |
| List | `.nt-template--list` | header, toolbar, table or grid, footer with summary and pagination. Below 30rem use the data grid's adaptive record mode ([data-components.md](data-components.md)). |
| Detail | `.nt-template--detail` | header with actions, main facts in panels, related status in a sticky aside. |
| Create / edit | `.nt-template--form` | A `<form>`: `.nt-form` sections in `__main`, actions in a footer that stays at the bottom of the viewport. Narrow column (`--nt-container-lg`). |
| Settings | `.nt-template--settings` | header plus `.nt-settings-layout` (section navigation and `.nt-settings-section` blocks). |
| Dashboard | `.nt-template--dashboard` | `__grid` of `.nt-stat`, then `__grid` of panels; one panel may be `--wide`. |
| Search results | `.nt-template--search` | toolbar with the query, facets in an aside (`__facets`, a `fieldset`), a `role="status"` summary and `__results` list. |
| First run | `.nt-template--first-run` | `.nt-empty-state` with one primary action, then `__steps` (an ordered list of next steps). |

Rules the recipes follow:

- Name every landmark and group (`aria-labelledby` or `aria-label`).
- Status and counts that change (search summary) use `role="status"`.
- Results link text must describe the destination; the link is inside the
  result heading, not a separate "View" link.
- Empty, loading and error states come from `content-state` and the data
  grid's `__empty`, `__loading` and `__error` ([states-feedback-and-recovery.md](states-feedback-and-recovery.md)).
- Templates carry no business semantics; the application supplies data,
  and gallery fixtures are labeled demonstration data.

## SSR renderers

None. The structure varies too much per page to fix in a renderer; the
templates are markup recipes plus CSS, which render the same on the server.

## Fixes made alongside

- `.nt-table` column headers used the muted text color on the muted surface
  (4.34:1 in the light theme). They now use `--nt-text-secondary`; row headers
  (`tbody th`) use the primary color on the surface background, as the data
  grid already does.
