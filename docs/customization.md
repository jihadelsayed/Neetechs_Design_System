# Customization contract

This is the public, supported way for an application to adapt `@neetechs/ui`
to its own brand and layout. Everything here is a CSS custom property or a
data attribute. No component source, class name or build step changes.

Override on `:root` (or on the element that carries `data-nt-theme`) in a
stylesheet loaded after `@neetechs/ui/styles.css`. The full list of tokens and
their defaults is generated in [token-reference.md](./token-reference.md).

Safe defaults: if an application sets nothing, every value below resolves to
the Neetechs identity described in [visual-identity.md](./visual-identity.md).

## What is public

| Need | Property or attribute | Default |
| --- | --- | --- |
| Primary brand color | `--nt-brand-primary` with `data-nt-brand` | Neetechs blue |
| Text on the primary color | `--nt-brand-primary-contrast` | `#ffffff` |
| Secondary accent (highlight) | `--nt-brand-accent` with `data-nt-brand` | amber per theme |
| Built-in accent presets | `data-nt-accent="blue \| green \| orange \| purple \| neutral"` | `blue` |
| Body font | `--nt-font-sans` | Inter stack |
| Display and heading font | `--nt-font-heading` | `var(--nt-font-sans)` |
| Monospace font | `--nt-font-mono` | system mono stack |
| Density | `data-nt-density="compact \| comfortable \| spacious"` | `comfortable` |
| Corner style | `data-nt-radius="none \| small \| medium \| large"` | `medium` |
| Exact corner scale | `--nt-radius-scale` (number) | `1` |
| Header height | `--nt-header-height` | `4rem` |
| Header inline padding | `--nt-header-padding-inline` | `var(--nt-space-5)` |
| Sidebar width | `--nt-sidebar-width` | `16rem` |
| Collapsed sidebar width | `--nt-sidebar-width-collapsed` | `4.5rem` |
| Content width | `--nt-content-max-width` | `90rem` |
| Reading width | `--nt-content-reading-width` | `45rem` |
| Footer spacing | `--nt-footer-padding-block`, `--nt-footer-padding-inline`, `--nt-footer-gap` | `space-10`, `space-4`, `space-8` |
| Component surfaces | `--nt-header-*`, `--nt-sidebar-*`, `--nt-footer-*`, `--nt-button-*`, `--nt-input-*`, `--nt-card-*` | semantic roles |

Primitive tokens (`--nt-color-*`, `--nt-space-*`, raw `--nt-radius-xs..full`)
are not a customization surface. Overriding them changes every theme at once
and bypasses contrast tuning; prefer the properties above.

## Brand colors

Set the inputs, then opt in with `data-nt-brand`. The library never declares
`--nt-brand-primary`, `--nt-brand-primary-contrast` or `--nt-brand-accent`, so
your value wins regardless of stylesheet order.

```html
<html lang="en" data-nt-theme="light" data-nt-brand>
```

```css
:root {
  --nt-brand-primary: #0f766e;
  --nt-brand-primary-contrast: #ffffff;
  --nt-brand-accent: #7c3aed;
}
```

What the brand layer derives from the primary color: primary action
background, hover and pressed shades (mixed toward black in light themes and
toward white in dark themes), focus ring, interactive and selected borders,
selection background, link color and the accent tints used by badges and
navigation. `--nt-brand-accent` drives the highlight role (`.nt-badge--highlight`
and other emphasis that is not a status). Success, warning, danger, info and
AI roles are never rebranded.

Precedence, highest first:

1. Forced colors (Windows contrast themes): the brand layer is disabled.
2. High contrast: `data-nt-contrast="high"` or the OS `prefers-contrast: more`
   preference (unless the user chose `data-nt-contrast="normal"`). Focus rings
   and borders return to maximum-contrast values.
3. `data-nt-brand` with your properties.
4. `data-nt-accent` presets.
5. Theme defaults.

### Validate contrast before shipping

Brand colors are application input, so the library cannot tune them per
theme. Check them in development or in a build script:

```ts
import { ntCheckBrandContrast } from '@neetechs/ui/appearance';

const report = ntCheckBrandContrast({ primary: '#0f766e', primaryContrast: '#ffffff' });
if (!report.ok) console.warn(report.issues.map((issue) => issue.message).join('\n'));
```

The check requires 4.5:1 for text on the primary color (WCAG 1.4.3) and 3:1
for the primary color against each theme canvas, which is what focus rings and
selected borders need (WCAG 1.4.11). A color that only passes in one theme can
be limited with `themes: ['light']`, but then the application must not offer
the other theme with that brand.

## Typography

```css
:root {
  --nt-font-sans: 'Source Sans 3', system-ui, sans-serif;
  --nt-font-heading: 'Fraunces', Georgia, serif;
}
```

Load the font files yourself. Arabic and other scripts fall back through the
stack, so keep a script-capable fallback when replacing `--nt-font-sans`.

## Density and corner style

```html
<html lang="en" data-nt-theme="dark" data-nt-density="compact" data-nt-radius="small">
```

Density changes control heights, paddings and gaps; target sizes never drop
below WCAG 2.5.8 minimums. Corner style scales every semantic radius role
(buttons, inputs, cards, dialogs, menus) and keeps pills, badges and avatars
round. Both attributes work on any subtree as well as on `<html>`.

## Layout dimensions

```css
:root {
  --nt-header-height: 3.5rem;
  --nt-sidebar-width: 18rem;
  --nt-content-max-width: 75rem;
  --nt-footer-padding-block: var(--nt-space-6);
}
```

The application shell, header, sidebar, mobile navigation and settings layout
all read these properties, so sticky offsets and grid tracks stay aligned.

## Branding examples

A product with a teal brand, a serif display face and squarer corners:

```css
:root {
  --nt-brand-primary: #0f766e;
  --nt-brand-accent: #b45309;
  --nt-font-heading: 'Fraunces', Georgia, serif;
  --nt-radius-scale: 0.5;
}
```

A dense internal tool that keeps the Neetechs palette:

```html
<html lang="en" data-nt-theme="dark" data-nt-density="compact">
```

A single card restyled without touching global tokens:

```html
<div class="nt-card" style="--nt-card-radius: 0; --nt-card-elevation: none">Flat card</div>
```

## What not to do

- Do not override `--nt-accent` or `--nt-action-primary-*` directly: the
  derived hover, focus and selection colors would fall out of step, and high
  contrast could no longer win. Use the brand inputs.
- Do not put brand colors in `--nt-color-*` primitives.
- Do not hide focus rings to match a brand; change the brand color instead.
