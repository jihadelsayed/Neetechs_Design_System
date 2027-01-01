# Motion and native mobile execution checklist

Persistent resume point for the 2027-01-01 assignment. Update after every task. Evidence is command output or test names, never intent.

## Next actionable task

Interactive gallery (web): one page per pattern with live demo, source, platform matrix, light/dark, RTL, reduced-motion toggle; served by `scripts/serve-test-gallery.mjs`; Playwright screenshots. Then SwiftUI and Compose libraries.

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

## In progress

(none)

## Pending (in dependency order)

5. Interactive gallery (web first, then Qt, Android, iOS examples).
6. SwiftUI library (SPM) and Jetpack Compose library (Gradle/Maven) with generated tokens.
7. Neetechs_SDK Swift and Kotlin packages.
8. Vault Android (Kotlin/Compose), then Vault iOS source.
9. Consumer integration (Vault, Apply first).
10. Final qualification, docs, package candidates.

## Blocked

- iOS compile/device qualification: no macOS/Xcode on this machine. iOS source continues; qualification stays "blocked".
- Publishing/deployment: needs explicit owner authorization.
