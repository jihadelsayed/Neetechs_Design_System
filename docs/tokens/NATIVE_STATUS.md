# Native library status (DS gates)

| Gate | State | Evidence |
|---|---|---|
| DS-001 inventory | done | `docs/inventory/DS-001-inventory.md` |
| DS-002 schema | first version | `tokens/neetechs.tokens.json`; palette decision pending owner review |
| DS-003 generators | done for QML/Python/C++ | `npm run check:native-tokens`, `tests/unit/native-tokens.test.mjs` |
| DS-004 QML module | 9 primitives ported (NButton, NIcon, NMenu, NNavBar, NPanel, NSearchField, NSlider, NSwitch, NTile) | CMake `Neetechs::UI`; 19 offscreen gallery tests pass in WSL Debian (Qt 6, software backend) |
| DS-004 remaining | checkbox, radio, select, tabs, dialog, toast, progress, list/table | not started |
| DS-005 effects | not started | |
| DS-006 gallery | native gallery only (3 widths, dark/light/high contrast, LTR/RTL, 1.5x text); no web gallery parity, no screenshot diffing, no real-device run | |

Run: `cmake -S . -B build-native -DBUILD_TESTING=ON && cmake --build build-native && ctest --test-dir build-native` (needs Qt 6 dev packages; icons come from the Breeze theme).
Import: `import Neetechs.UI`; set `NeetechsTokens.scheme` (`dark|light|highContrast`), `.profile`, `.reduceMotion` from the host. NNavBar takes `items: [{id,label,icon}]`.
Limitations: icon theme names rely on the host icon theme (bundled glyphs via `NIcon.glyph`); the Environment GPL copy is the origin of the ported code (single-author, relicensed MIT by the owner; see DS-001).
