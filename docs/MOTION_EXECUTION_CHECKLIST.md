# Motion and native mobile execution checklist

Persistent resume point for the 2027-01-01 assignment. Update after every task. Evidence is command output or test names, never intent.

## Next actionable task

SwiftUI Design System library (SPM): new directory `swift/` with generated tokens (extend `scripts/generate-native-tokens.mjs`), NeetechsUI components + motion (tap, squash toggle, hold-to-confirm, action button, search expand, favourite, skeleton handoff), reduced motion via `accessibilityReduceMotion`, XCTest sources. iOS compile is blocked (no macOS); record and continue to Compose.

## Completed

| Task | Evidence | Commit |
| --- | --- | --- |
| Emil Kowalski suite installed (17 skills, MIT, `3ee2f06`) | `skills-lock.json`, `.agents/skills` | workspace |
| ui-ux-pro-max installed from `nextlevelbuilder/ui-ux-pro-max-skill` (MIT, `c5bf3c9`, Socket 0 alerts) | `.claude/skills/ui-ux-pro-max`, `scripts/search.py` run | workspace |
| Web motion tokens, patterns.css, behaviors/motion.ts | `npm test` 289 pass; 5 Chromium tests pass | dc7d792 |
| Web RTL, axe (6 theme×dir), reduced motion, screenshots (6 baselines), hold clock, handoff, origin overlay | 16 Chromium tests pass; `npm test` 289 pass. Found+fixed: heart animation survived reduced motion (specificity) | see git log |
| Qt/QML parity: NHoldButton, NSearchExpand, NFavoriteButton, NSkeletonHandoff, NButton.tapFeedback, NSwitch.squash, NProgressButton.outcome, motion tokens | WSL ctest 30/30; run via `scratchpad/qmltest.sh` recipe (copy CMakeLists, cmake, qml, tests, translations, scripts, tokens, generated to ~/dsqt; strip CR; cmake; build; ctest) | see git log |
| Python/PySide6 parity: `motion.py`, HoldToConfirmButton, ActionButton, SearchExpand, FavoriteButton, SkeletonHandoff; constants parity test | unittest 25 pass; clean-venv upgrade 0.1.0→0.1.1.dev1 | see git log |
| Distribution audit + DEB 0.1.9-1 candidate (QML version bump) | apt-get -s upgrade, DEB contents | see git log |
| Web motion gallery `playground/motion.html` (10 patterns: demo, doc, source, 5-platform table; theme/accent/dir/motion controls) | 6 Chromium tests: content, axe dark/light RTL, live demos, reduced motion, 4 screenshots | see git log |
| Jetpack Compose library `com.neetechs:ui-compose` (tokens generated, theme, NtButton/NtSwitch/NtHoldButton/NtActionButton/NtFavoriteButton/NtSkeletonHandoff/NtSearchExpand/NtSegmentedControl) | Gradle 9.0 + AGP 8.13: 11 Robolectric Compose tests pass (hold cancel/confirm/slide-off/a11y never confirms/reduced keeps clock, busy refusal, handoff, Escape, semantics); `assembleRelease` AAR built (92 KB). Found+fixed: search field collapsed on first focus callback. Not published. Android SDK 35 installed locally under ANDROID_HOME | b360d35 |
| Swift package `NeetechsUI` (+ Foundation-only `NeetechsUICore`: tokens, motion, HoldToConfirmMachine, ActionMachine) | Swift 6.1.2 on Linux (WSL): 12 XCTest tests pass. SwiftUI layer (Theme.swift, Controls.swift) written but NOT compiled: needs Xcode | see git log |

## In progress

(none)

## Pending (in dependency order)

5. Gallery for Qt (existing `design-gallery-test` app: add motion page), Android and iOS examples.
6. (done: Compose, Swift Core) Remaining: Compose/SwiftUI gallery apps, origin-aware menu, pill glide for QML.
7. Neetechs_SDK Swift and Kotlin packages.
8. Vault Android (Kotlin/Compose), then Vault iOS source.
9. Consumer integration (Vault, Apply first).
10. Final qualification, docs, package candidates.

## Blocked

- SwiftUI view layer compile, snapshot and device qualification (Core logic is qualified on Linux only): no macOS/Xcode on this machine. iOS source continues; qualification stays "blocked".
- Publishing/deployment: needs explicit owner authorization.
