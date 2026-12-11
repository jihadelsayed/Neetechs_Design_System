# Neetechs visual identity

The default identity every Neetechs application gets with no configuration.
Applications that need their own brand use the
[customization contract](./customization.md); this page describes what they
start from. Exact values are in [token-reference.md](./token-reference.md).

## Character

Calm, precise and dense enough for work. The dark theme is the default: an
obsidian blue-black frame with slightly lifted surfaces, cool neutral text and
a single blue action color. Warm amber is the Neetechs signature: it appears in
the product mark, the orange accent preset and the highlight role, never as a
status color.

## Color

| Role | Token | Dark | Light |
| --- | --- | --- | --- |
| Page canvas | `--nt-bg-app` | obsidian 950 | gray 50 |
| Sidebar and header | `--nt-bg-sidebar`, `--nt-bg-header` | obsidian 900 | white |
| Surface (cards) | `--nt-bg-surface` | obsidian 850 | white |
| Raised and hover | `--nt-bg-surface-raised` | obsidian 800 | white |
| Primary action | `--nt-action-primary-bg` | brand blue | accessible blue |
| Highlight | `--nt-highlight` | amber 400 | amber 700 |
| AI | `--nt-ai-fg` | lavender | purple 600 |

Rules:

- One primary action color per screen. Secondary emphasis uses the highlight
  role; statuses use success, warning, danger and info.
- Surfaces separate by a step of lightness plus a subtle border, not by heavy
  shadows. High contrast removes elevation entirely.
- Color never carries meaning alone: every state pairs it with text, an icon or
  a shape change.

## Typography

Inter (with Noto Sans Arabic for Arabic) at a 15px body size (0.9375rem). Titles, headings
and display text use `--nt-font-heading`, which equals the body family unless a
brand sets a display face. Labels are medium weight with slight positive
tracking; numbers in tables use tabular figures.

## Space, shape and size

- A 4px rhythm (`--nt-space-*`), expressed in rem.
- Controls are 40px tall in comfortable density (44px in spacious). Target
  size roles keep 40px minimums, 44px for primary actions.
- Corners: 8px for controls, 16px for cards and panels, 20px for dialogs and
  drawers; pills and avatars are fully round. `data-nt-radius` scales them.
- Icons are 20px in controls and navigation, 16px in dense rows.

## Elevation and layering

Elevation is semantic (`--nt-elevation-card`, `--nt-elevation-popover`,
`--nt-elevation-dialog`) and layering uses named z-index roles from
`--nt-z-base` to `--nt-z-command-palette`. See [layering.md](./layering.md).

## Motion

Short, functional transitions (120 to 260ms) on color, opacity and transform.
`prefers-reduced-motion` and `data-nt-motion="reduced"` remove movement.
See [glass-and-motion.md](./glass-and-motion.md).

## Product mark

`.nt-brand-mark` renders the compact Neetechs mark: amber on obsidian in every
theme, because it is artwork rather than interface color. Under forced colors
it switches to system colors.

```html
<span class="nt-brand-mark" aria-hidden="true">N</span>
```
