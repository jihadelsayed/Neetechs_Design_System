---
name: neetechs-web-design
description: Design rules for Neetechs web applications - which package owns what, how to configure the shared shell, header, sidebar, footer and language selector, and the visual quality bar. Use when building, restyling, reviewing or migrating any Neetechs web screen.
---

# Neetechs web design

One design system, one set of shared components, many application structures. This repository is
public: keep private product details out of it. For token and accent rules use the
`neetechs-design-system` skill beside this one.

## Who owns what

| Package | Owns |
| --- | --- |
| `@neetechs/ui` | Tokens, themes, CSS, icons, framework-free renderers and behavior |
| `@neetechs/angular` | Angular shell, header, sidebar, footer, navigation, appearance |
| `@neetechs/sdk`, `@neetechs/auth`, `@neetechs/cli` | API runtime, sign-in, tooling. No visual rules |
| The application | Routes, menu entries, permissions, product screens, wording |

If a screen needs something reusable that is missing or wrong, change it here first, test it, then
use it. Do not patch it with CSS in the application. React and plain applications use
`@neetechs/ui` directly; never add Angular to them.

## Choosing the structure

* Public site: `layout: 'public'`, header `public`, footer `marketing`, no sidebar.
* Workspace: `layout: 'workspace'` or `'dashboard'`, sidebar `collapsible`, footer `workspace`.
* Sign-in: `layout: 'auth'`, header `auth`, footer `minimal`.
* Settings and documentation: `'settings'`, `'documentation'`. Tools that fill the window:
  `'split'`, `'fullscreen'`. Inside another page: `'embedded'`.

One header per page. One place for each destination: do not repeat the sidebar in the header.
Permission checks belong to the application; hiding a menu entry is not access control.

## Visual rules

* Purple is the primary accent, orange the second. Pink is not a brand color. A saved theme or
  accent always wins over a default.
* Dark surfaces are neutral graphite. Raise a surface by one step, never by a glow.
* One filled primary button per view. Everything else is secondary or ghost.
* A selected menu entry is a soft accent tint with an indicator bar. Never a bright fill.
* Group with space first, then a surface, then a line. Do not put a card inside a card.
* Sentence case everywhere. No all-caps labels, no emoji as icons, no letter tiles beside icons.
* Icons come from the shared registry. A list where some entries lack an icon stays aligned; a
  list where none has one is text only.
* Numbers in tables and metrics use tabular figures. Rank metrics; do not make every tile equal
  when one matters most.
* Motion answers an action, uses transform and opacity, and stays under 300 ms.

## Before calling it done

1. Look at it, in dark and light, at 320, 390, 768, 1024, 1440 and 1920 pixels, and right to left.
2. Keyboard through it: focus is visible, Escape closes, focus returns.
3. No horizontal scroll, no cut-off labels, no axe violations.
4. Loading, empty, error and disabled states exist and say what to do next.
5. The application's own CSS got smaller, not larger.

See every option live in `playground/` (`npm run build`, then `node scripts/serve-test-gallery.mjs`
and open `/playground/index.html`). Configuration reference: `docs/component-usage.md`. Migration
status: `docs/WEB_ECOSYSTEM_MIGRATION.md`.
