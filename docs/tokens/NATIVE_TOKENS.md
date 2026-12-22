# Native tokens (DS-002/003)

Source: `tokens/neetechs.tokens.json` (DTCG-style: `$type`, `$value`, `{alias}`, colours themed as `dark` / `light` / `highContrast`).
Generate: `npm run generate:native-tokens`. Drift check: `npm run check:native-tokens` (also in `tests/unit/native-tokens.test.mjs`).

| Output | Path | Consumer |
|---|---|---|
| QML singleton | `qml/Neetechs/UI/NeetechsTokens.qml` | Qt Quick / PySide6 Qt Quick. Injectable `scheme`, `profile`, `reduceMotion`, `touchMode`; no app globals. |
| Python | `python/neetechs_ui/tokens.py` (package `neetechs-ui`, with `theme.py`: QPalette + QSS adapter) | Qt Widgets palette/QSS adapters, `duration_ms`, `size_class` |
| C++ header | `generated/cpp/neetechs_tokens.h` | `neetechs::ui` constants (ARGB) |

Outputs are never edited by hand. Colours use Qt `#AARRGGBB`.

## Relationship to the web CSS
The `--nt-*` CSS is unchanged, still hand-authored and still the web contract. The native source defines the brand palette (violet `#6d3fc0`, amber `#f59e0b`, no pink) as the `brand` profile. The web default stays navy/blue; changing it needs a versioned owner decision (see DS-001 palette conflict). Saved web accent preferences are untouched.

Timing tokens (ms): feedback 100, launcher 200, open 220, close 180, minimize 280, workspace 300, lockReveal 350. Profiles scale them (performance 0.6, balanced 1, premium 1.15); reduced motion forces 0. High contrast disables translucency and blur.

## Known gaps
- Web CSS is not yet generated from this source (CSS parity check is future work, DS-009).
- High-contrast values are first proposals and need contrast verification in DS-006.
