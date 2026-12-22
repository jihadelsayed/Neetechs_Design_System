# DS-001 — Inventory (2026-12-22)

Evidence for gate DS-001 of [UNIVERSAL_DESIGN_SYSTEM_PLAN.md](../UNIVERSAL_DESIGN_SYSTEM_PLAN.md). Read-only audit; no consumer repo was modified.

## Revisions inspected

| Repository | Revision | Uncommitted work (left untouched) |
|---|---|---|
| Neetechs_Design_System | 2629189 (main, 0.4.2) | none |
| Neetechs_Environment | 63ba0b3 (main) | none |
| Neetechs_Desktop | 7ceee5f | 7 files (another agent/user) |
| Neetechs_Bridge | e378e74 | none |
| Neetechs_Apply_Agent | ebf28913 | none |
| Neetechs_Documents / Forms / Bookmarks / Browser | c8afe1a / c57dc33 / 6c56a2d / 176bc6b | none |
| Neetechs_Vault | 91f9819 | none |
| Neetechs_Frontend / Myaccount / Apply / Developer / devices | b02a510 / 5c9852c / 18bf6d5 / 61933c1 / aa2ca74 | present, untouched |

## Web (`@neetechs/ui` 0.4.2, MIT)
- Token CSS in `src/styles/tokens/`: color, typography, spacing, radius, size, elevation, motion, layout, breakpoints, z-index, icon, compatibility (`--nt-*`, about 350 declarations). Themes in `src/styles/themes`, appearance runtime in `src/appearance` (manager, cookie/storage, SSR prepaint, contrast).
- 48 component folders (button … tree), behaviours in `src/behaviors`, shell/navigation/patterns/ai/domain layers.
- Palette: navy/blue (`--nt-bg-app #0b0e14`, `--nt-accent #528ef5`); lavender reserved for AI. Orange, green, purple and neutral accents are user-selectable; saved preferences outrank defaults.
- Motion: durations 0/120/180/260/420/300 ms, easings standard/enter/exit/glide/spring.
- No machine-readable token source exists; CSS is hand-written. Parity checks are CSS-only (`check:tokens`, `check:token-reference`).

## Environment QML (`ui/design`, GPL-2.0-or-later repo)
- `Tokens.qml` singleton (colour, geometry, type, motion, size classes `compact<600<medium<1024<expanded`, nav mode bottom/rail/sidebar, touch hit size) and primitives NButton, NIcon, NMenu, NNavBar, NPanel, NSearchField, NSlider, NSwitch, NTile (~480 lines), plus 9 line icons and `neetechs-logo.png`. Gallery at `tests/design/Gallery.qml` renders in a CMake test matrix (size × theme × direction).
- Palette: violet `#6d3fc0`, amber `#f59e0b`, night `#1b1030`, dark `#14161c`/`#1b1e27`. Motion: feedback 100, launcher 200, open 220, close 180, minimize 280, workspace 300, lock 350 ms; profiles performance 0.6, balanced 1, premium 1.15; reduce-motion 0.
- Coupling to remove on extraction: `Tokens.qml` reads the app-global `accountPreferences`; `glyph()` uses `qrc:/neetechs/design/…`; NIcon relies on the Breeze icon theme.
- Not present: effects/glass, tables, dialogs, toasts, tabs, select, checkbox/radio, text input beyond search.

## Python / PySide6
- PySide6 ≥6.7 in Desktop, Bridge, Documents, Forms, Bookmarks, Browser, Apply_Agent.
- No shared styling. Bridge keeps its own `PALETTES` dict (`bridge/ui/design.py`, purple `#7730c7`/`#7e22ce`, orange `#fb923c`/`#b7460b`); Apply_Agent styles inline with `setStyleSheet` and hard-coded hex values. Desktop has no central tokens in `presentation/`.

## Other stacks
Angular web apps (Frontend, Myaccount, Apply, Developer, devices) consume `@neetechs/ui` / `@neetechs/angular`. Vault mobile is a Gemfile-based stack; no native toolkit decision recorded, so it consumes generated tokens only.

## Palette conflict (input to DS-002)
Web default is navy/blue; Environment, Bridge and the brand direction in the plan are purple/orange. Plan rule: propose, do not silently change web defaults or saved preferences. The shared token source will carry both as named profiles (`web-default`, `brand`) with the user-selectable accent.

## Component mapping

| Capability | Web today | Environment QML today | Library action |
|---|---|---|---|
| Button / icon button | yes | NButton | DS-004 port |
| Switch, slider | yes | NSwitch, NSlider | DS-004 port |
| Search / input | yes | NSearchField | DS-004 port + generalise |
| Panel / card / tile | yes | NPanel, NTile | DS-004 port |
| Menu | yes | NMenu | DS-004 port |
| Navigation rail/bottom/sidebar | yes | NNavBar | DS-004 port |
| Checkbox, radio, select, tabs, dialog, toast, progress, table, list | yes | none | DS-004 new |
| Glass / blur / profiles | partial (glass-and-motion.md) | motion only | DS-005 |

## Licence provenance
- Design System: MIT. Environment: GPL-2.0-or-later.
- `git log` for `ui/design` and `tests/design` shows a single author identity (the repository owner), so the owner holds the copyright and may license these files under MIT in the Design System while the Environment copy stays GPL. This is recorded as an assumption for owner confirmation; nothing from third parties is involved. Files carry no SPDX headers yet, so extraction adds `SPDX-License-Identifier: MIT`.
- Icons (9 SVG line glyphs) are self-drawn stroke paths with no upstream attribution. `neetechs-logo.png` is brand artwork and already ships in the web package. Breeze icons used at runtime by Environment are LGPL and are not extracted.
- `third_party/wlr-protocols` (Environment) is compositor-specific and stays there.

## Findings that drive DS-002/003
1. There is no single token source; three hand-maintained copies (CSS, QML, Python dict) already differ.
2. Motion durations disagree (web 120/180/260/300 vs Environment 100/200/220/180/280/300/350). Plan timing tokens (ms) are the target; web values stay as legacy aliases.
3. QML tokens depend on an app global and must become injectable.

## Status
DS-001: inventory complete. Next: DS-002 schema and DS-003 generators.
