# Configurable footer

`ntRenderFooter` generates markup for the existing `.nt-footer` styles
([site chrome](site-chrome.md)). It takes its links from the
[navigation engine](navigation.md), which supplies validated URLs,
permissions, active state, routing and registered actions. Hand-written
`.nt-footer` markup keeps working unchanged.

## Basic installation

```ts
import { ntFooterNavigationRegions, ntMountFooter } from '@neetechs/ui';
import { ntCreateNavigation } from '@neetechs/ui/navigation';
import '@neetechs/ui/styles.css';

const options = {
  branding: { name: 'Billing', tagline: 'Invoices without the busywork.' },
  copyright: { holder: 'Neetechs', year: 2026 },
  menus: [{ id: 'product', label: 'Product', children: [{ id: 'pricing', label: 'Pricing', route: '/pricing' }] }],
  legalMenus: [{ id: 'privacy', label: 'Privacy policy', route: '/privacy' }],
};
const engine = ntCreateNavigation({ regions: ntFooterNavigationRegions(options), currentPath: location.pathname });
ntMountFooter(document.querySelector('#footer')!, engine, options);
```

For server rendering, use `ntCreateFooterConfig(options, content)` and
`ntRenderFooter(config)`. The output is a deterministic string: the same
inputs always give the same markup, and the copyright year is never computed.
Angular applications use `<neetechs-footer>` from `@neetechs/angular/footer`.

## Configuration reference

Every field of `NtFooterOptions` is optional.

| Option | Default | Meaning |
| --- | --- | --- |
| `id` | `'nt-footer'` | Element id and prefix for heading ids. |
| `enabled` | `true` | `false` renders nothing. |
| `variant` | `'standard'` | `standard`, `raised`, `compact` (bottom bar only), `minimal` (brand and bottom bar), `marketing` (link columns for public sites), `workspace` (one quiet line for signed-in applications), `hidden` (renders nothing), `custom`. |
| `menuMode` | `'append'` when `menus` is set | Engine composition mode for the columns: `default`, `append`, `prepend`, `replace`, `none`. |
| `menus` | none | Columns. Each top-level group or section becomes a column with a heading. Loose top-level links share one column. Deeper groups become labelled sub-lists. |
| `legalMenus` | none | Links in the bottom bar. |
| `socialMenus` | none | Icon links. `icon` names an icon in the navigation icon registry (built-in: `mail`, `globe`, `rss`, `code`, `message`, `video` and the menu icons). Register brand logos with the engine's `icons` option. An entry without an icon shows its first letter. |
| `branding` | none | `{ name, tagline, logo, homeRoute }`. |
| `copyright` | none | `{ holder, year, notice }`, rendered as "© year holder notice". Pass the year explicitly. |
| `features` | all on | `branding`, `social`, `navigation`, `copyright`, `legal`. |
| `regions` | per variant | The same five parts, turned on or off individually. |
| `labels` | English | `navigation`, `social`, `legal`, `newTab`. |
| `direction` | inherited | `'ltr'` or `'rtl'`. |

`ntMountFooter(host, engine, options, mount)` also takes mount options:

- `regions`: engine region names. The default is `NT_FOOTER_REGIONS`: `footer`, `footer-legal` and `footer-social`.
- `outlets`: slots with framework content.
- `onNavigate`: handles the internal brand link.
- `onRender`: called after every render.

The returned mount has `update(options)` and `destroy()`.

## Links and security

Every label is escaped. Every URL passes the engine's link check:
`http`, `https`, `mailto`, `tel` and relative references are accepted, and
`javascript:`, `data:` and other schemes are dropped. Logo URLs use the same
check as the header. Links that open a new tab get `rel="noopener noreferrer"`
and a spoken "opens in a new tab". Action entries run only callbacks
registered in the engine.

## Slots

There are three slots:

- `start`: the brand column;
- `end`: a column after the link columns;
- `bottom`: the bottom bar, after the legal links.

Each slot either appends to the default content or replaces it. Slot nodes
are kept across re-renders.

```ts
ntMountFooter(host, engine, options, {
  outlets: { end: 'append', bottom: 'append' },
  onRender: (footer) => footer?.querySelector('[data-nt-footer-slot="end"]')?.append(newsletterForm),
});
```

## Responsive behavior

The footer is a query container, so it lays itself out by its own width,
not the viewport's:

- **Below 48rem:** one column, with the brand above the link columns; the bottom bar stacks.
- **48rem and up:** the brand sits beside the link grid, and the bottom bar becomes one row.
- **80rem and up:** wider padding.

Link columns wrap automatically. Layout uses logical properties throughout,
so RTL mirrors it. On coarse pointers, touch targets grow to 44px.

## Accessibility

- The link columns sit in a `nav` landmark. Each column list is named by its heading.
- The social and legal lists have accessible names.
- Social links carry their label as the accessible name and as a tooltip.
- The current page gets `aria-current="page"`, which is also underlined in forced-colors mode.
- Every interactive element has a focus ring, and transitions are disabled under reduced motion.
