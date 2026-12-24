# Using the shared components

One page per application structure question: which part to use and how to configure it. Every
option is documented in the linked reference. See them live in the
[playground](../playground/index.html): `npm run build`, `node scripts/serve-test-gallery.mjs`, then
open `/playground/index.html`. Every playground setting is in the URL, so a state can be linked.

## Shell

`ntMountAppShell(host, engine, options, mount)`, or `<neetechs-app-shell>` in Angular. Pick a
`layout`, then leave out the regions you do not need. A missing region leaves no gap.
[Reference](./app-shell-composition.md)

```ts
ntMountAppShell(host, engine, {
  layout: 'dashboard',
  header, sidebar: { variant: 'collapsible', menus }, footer: { variant: 'workspace' },
});
```

## Header

One header, configured by `variant` (`public`, `compact`, `auth` and more), regions and features.
Navigation entries that do not fit move into a "More" menu (`labels.more`), so labels are never cut.
Theme, language and notification controls are icons with an accessible name.
[Reference](./header-configuration.md)

## Sidebar

- Flat list: an array of entries. Sections: `{ kind: 'section', label, children }`. Leave out the
  label for a group without a heading.
- Nested menus: `children` on an entry, up to four levels. The group holding the current page opens
  by itself. `accordion: true` keeps one group open.
- Text only: `iconMode: 'none'`, or give no entry an icon.
- Icon rail: `variant: 'icons'`, or `collapsible` and let people choose. Groups open a submenu.
- Disabled entry with a reason: `disabled: true, tooltip: 'Needs the Pro plan'`.

[Reference](./sidebar-configuration.md)

## Icons

Use registry names (`home`, `shield`, `form`, `sliders`), never emoji or pasted SVG. Add a product
icon with the engine's icon registry. An icon that several products need belongs in
`src/navigation/icons.ts`.

## Language selector

```ts
const language = ntCreateLanguageMenu({
  current: 'sv',
  languages: [{ code: 'en', nativeName: 'English' }, { code: 'sv', nativeName: 'Svenska' }],
  href: (code) => ntLocaleHref(currentUrl, code, { locales: ['en', 'sv'], unprefixed: 'en' }),
});
```

- Pass it to the header as `language`, or show it alone with `ntMountLanguageSelector`.
- With `href` each language is a real link: separate builds per language, deep links and open in new
  tab keep working. `ntLocaleHref` keeps the path, query and fragment. It accepts only same-origin
  results.
- Without `href` a choice is an action; the application switches the language at runtime.
- Lists of ten or more get a filter when you pass `filter: { label, emptyLabel }`.
- Store the language choice where the application already stores it. The selector stores nothing.

## Footer

`marketing` on public sites, `workspace` in signed-in applications, `minimal` on sign-in, `hidden`
where the window is a tool. [Reference](./footer-configuration.md)

## Theme, accent, density

The appearance manager owns these. Do not write a second theme service.
[Reference](./appearance-manager.md)

## Forms

Label above the control, help or error below it, one column by default. Mark errors with
`aria-invalid` and say how to fix them. [Reference](./form-components.md)

## Tables and dashboards

- Put a table in `.nt-table-container` so it scrolls inside its own area on small screens.
- `.nt-stat-grid` for metrics: lead with the one that needs action. Do not add a tile to fill a row.
- Start from a page template (`.nt-template--dashboard`, `--list`, `--form`, `--detail`).
  [Reference](./page-templates.md)

## Right to left and small screens

Components use logical properties, so `dir="rtl"` is enough. The sidebar becomes a drawer below
64rem. Check 320 pixels first; it finds most problems.
