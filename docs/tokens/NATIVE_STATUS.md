# Native library status (DS gates)

| Gate | State | Evidence |
|---|---|---|
| DS-001 inventory | done | `docs/inventory/DS-001-inventory.md` |
| DS-002 schema | first version | `tokens/neetechs.tokens.json`; palette decision pending owner review |
| DS-003 generators | done for QML/Python/C++ | `npm run check:native-tokens`, `tests/unit/native-tokens.test.mjs` |
| DS-004 QML module | 24 components: the earlier 19 plus NTextField, NFormField, NDrawer, NBreadcrumbs, NPagination; library strings translated to ar and sv (`translations/`) | CMake `Neetechs::UI`; 27 offscreen gallery tests (LTR/RTL, three themes, dialog, drawer, translated) pass in WSL Debian (Qt 6.8.2, software backend) |
| DS-004 remaining | data table/grid, popover | backlog |
| DS-008 Python package | `python/neetechs_ui` (tokens + `theme.apply(app, scheme)` QPalette/QSS for Qt Widgets); 8 unittest cases incl. WCAG contrast of text/focus tokens in all three schemes and a real QApplication run (PySide6 6.12, offscreen); Bridge migrated (colours from tokens, pinned snapshot, 52 Bridge tests pass); Apply Agent palette now generated (values unchanged); Desktop pilot pending | `py -3.12 -m unittest discover -s tests/python` |
| DS-009 web parity | `docs/tokens/WEB_NATIVE_PARITY.md`, `npm run check:native-parity`: 15 rows enforced equal, 13 recorded differences (palette, 6px radius, 100/200ms timings, 600px breakpoint); web CSS untouched | unit test in `native-tokens.test.mjs`; Playwright browser regression 492/492 pass (2026-12-22, one spec file per process, 32 files, `--workers=1`, Windows; web CSS unchanged); Angular/SSR app and consumer pilots not run |
| DS-008 desktop palette | `python/neetechs_ui/desktop_palette.py` generated from the web dark theme (orange and blue accents) with 4 documented desktop overrides; `npm run check:desktop-palette` | contrast tests incl. border-strong 3:1 |
| DS-005 effects | NGlassSurface: alpha by profile, in-scene MultiEffect blur only in premium, opaque in performance/reduced motion/high contrast | gallery-profile-performance/premium render; no frame-pacing measurement, no 4 GB laptop run, compositor blur not part of the library |
| DS-006 gallery | native gallery (3 widths, dark/light/high contrast, LTR/RTL, 1.5x text); no web gallery parity, no screenshot diffing, no real-device run | |
| DS-007 Environment pilot | snapshot 249a255 consumed (Environment 4c955fa): 36 of 37 tests; `launcher-catalog` (C++, does not load the snapshot) is intermittent. No Preview-Neetechs.cmd run, no DEB upgrade test | `ctest` with `NEETECHS_BUILD_WAYLAND_SESSION=ON` |
| DS-010 packaging | release candidates built, not published (see below) | 277 npm tests, 11 Python tests; wheel and npm tarball installed in clean directories; CMake consumer in `tests/consumer` |

Run: `cmake -S . -B build-native -DBUILD_TESTING=ON && cmake --build build-native && ctest --test-dir build-native` (needs Qt 6 dev packages; icons come from the Breeze theme).
Import: `import Neetechs.UI`; set `NeetechsTokens.scheme` (`dark|light|highContrast`), `.profile`, `.reduceMotion` from the host. NNavBar takes `items: [{id,label,icon}]`.
Limitations: icon theme names rely on the host icon theme (bundled glyphs via `NIcon.glyph`); the Environment GPL copy is the origin of the ported code (single-author, relicensed MIT by the owner; see DS-001).

### Qt Widgets appearance checkpoint (2026-12-26)

The `neetechs-ui` 0.1.1.dev1 preview adds `ThemeBinding` for Qt system appearance
and explicit light, dark and high contrast preferences. The binding uses the
generated palette and QSS. Unknown system appearance resolves to light.

On Debian 13 AMD64 with Python 3.13 and PySide6 6.10.2, all 14 Python tests passed
offscreen. The appearance test delivers Qt color-scheme signals and checks both the
palette and stylesheet, including explicit preference priority and return to system
mode. DS-008 still requires the Desktop consumer pilot, including native appearance
events, lifecycle and IPC behavior, compact layouts, translation and accessibility
checks on the target platforms.

## Release candidates (2026-12-23, not published)

| Artifact | Version | Built | Tested |
|---|---|---|---|
| `@neetechs/ui` npm tarball (adds `./tokens.json`) | 0.4.3 | yes | clean install; Angular 20.1.0 consumer build |
| `neetechs-ui` wheel and sdist | 0.1.0 | yes | `twine check`; wheel imported and themes applied (PySide6, offscreen, Windows) |
| `neetechs-ui-qml`, `neetechs-ui-dev` DEB, amd64 | 0.1.0-1 | yes | apt dependency simulation; extracted-root CMake consumer with `import Neetechs.UI` |
| the same, arm64 | 0.1.0-1 | yes | **not tested** (no arm64 system) |

Debian packages: `sh packaging/build-deb.sh <out> [amd64|arm64]` (needs cmake, a C++ compiler and qt6-l10n-tools).
A real `apt install` on a clean machine has not been run.
