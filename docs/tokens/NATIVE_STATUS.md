# Native library status (DS gates)

| Gate | State | Evidence |
|---|---|---|
| DS-001 inventory | done | `docs/inventory/DS-001-inventory.md` |
| DS-002 schema | first version | `tokens/neetechs.tokens.json`; palette decision pending owner review |
| DS-003 generators | done for QML/Python/C++ | `npm run check:native-tokens`, `tests/unit/native-tokens.test.mjs` |
| DS-004 QML module | 19 components (adds NComboBox, NDialog, NToast, NListRow): ported NButton, NIcon, NMenu, NNavBar, NPanel, NSearchField, NSlider, NSwitch, NTile; new NCheckBox, NRadioButton, NProgressBar, NTabBar/NTabButton, NGlassSurface | CMake `Neetechs::UI`; 23 offscreen gallery tests (incl. open dialog LTR/RTL) pass in WSL Debian (Qt 6.8.2, software backend) |
| DS-004 remaining | data table/grid, drawer, popover, breadcrumbs, pagination | not started |
| DS-008 Python package | `python/neetechs_ui` (tokens + `theme.apply(app, scheme)` QPalette/QSS for Qt Widgets); 8 unittest cases incl. WCAG contrast of text/focus tokens in all three schemes and a real QApplication run (PySide6 6.12, offscreen); Bridge migrated (colours from tokens, pinned snapshot, 52 Bridge tests pass); Apply Agent palette now generated (values unchanged); Desktop pilot pending | `py -3.12 -m unittest discover -s tests/python` |
| DS-009 web parity | `docs/tokens/WEB_NATIVE_PARITY.md`, `npm run check:native-parity`: 15 rows enforced equal, 13 recorded differences (palette, 6px radius, 100/200ms timings, 600px breakpoint); web CSS untouched | unit test in `native-tokens.test.mjs`; Playwright browser regression 492/492 pass (2026-12-22, one spec file per process, 32 files, `--workers=1`, Windows; web CSS unchanged); Angular/SSR app and consumer pilots not run |
| DS-008 desktop palette | `python/neetechs_ui/desktop_palette.py` generated from the web dark theme (orange and blue accents) with 4 documented desktop overrides; `npm run check:desktop-palette` | contrast tests incl. border-strong 3:1 |
| DS-005 effects | NGlassSurface: alpha by profile, in-scene MultiEffect blur only in premium, opaque in performance/reduced motion/high contrast | gallery-profile-performance/premium render; no frame-pacing measurement, no 4 GB laptop run, compositor blur not part of the library |
| DS-006 gallery | native gallery only (3 widths, dark/light/high contrast, LTR/RTL, 1.5x text); no web gallery parity, no screenshot diffing, no real-device run | |

Run: `cmake -S . -B build-native -DBUILD_TESTING=ON && cmake --build build-native && ctest --test-dir build-native` (needs Qt 6 dev packages; icons come from the Breeze theme).
Import: `import Neetechs.UI`; set `NeetechsTokens.scheme` (`dark|light|highContrast`), `.profile`, `.reduceMotion` from the host. NNavBar takes `items: [{id,label,icon}]`.
Limitations: icon theme names rely on the host icon theme (bundled glyphs via `NIcon.glyph`); the Environment GPL copy is the origin of the ported code (single-author, relicensed MIT by the owner; see DS-001).
