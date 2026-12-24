# Neetechs brand palette

The default colors of `@neetechs/ui`. Applications use the semantic `--nt-*` tokens and never copy
these values. Exact values for every token are in [token-reference.md](./token-reference.md).

## Direction

Purple is the primary brand accent and orange the second. Pink is not a brand color. Surfaces are
neutral graphite in the dark theme and white on light gray in the light theme, so the accent is the
only color that asks for attention.

| Role | Token | Dark | Light |
| --- | --- | --- | --- |
| Page canvas | `--nt-bg-app` | `#101218` | gray 50 |
| Header and sidebar | `--nt-bg-header`, `--nt-bg-sidebar` | `#14161c` | white |
| Card | `--nt-bg-surface` | `#1b1e27` | white |
| Raised | `--nt-bg-surface-raised` | `#252936` | white |
| Accent | `--nt-accent` | purple 400 `#a588e6` | purple 600 `#6d3fc0` |
| Filled action | `--nt-action-primary-bg` | `#7a4fd0`, white text | purple 600, white text |

## Meaning

- Accent: primary buttons, the selected destination, links, focus and progress. It never means
  "succeeded".
- Green, amber, red, light blue: success, warning, error and information, always with text or an icon.
- AI roles (`--nt-ai-*`): only for content an AI produced or suggested. They stay independent of the
  chosen accent.

## Preferences

The default preference is `{ theme: 'system', accent: 'purple', density: 'comfortable',
reduceMotion: 'system', highContrast: 'system' }`. Orange, blue, green and neutral stay available.
**A saved theme or accent always outranks the default and is never reset.**

An application that sets `data-nt-accent="blue"` in its `index.html` keeps blue until it removes the
attribute: that is a choice made in the application, not a saved preference.

## History

- 0.5.0: purple default accent and graphite dark surfaces (before: blue accent, obsidian navy).
- The obsidian ramp still exists. The product mark and the native desktop palette use it.
