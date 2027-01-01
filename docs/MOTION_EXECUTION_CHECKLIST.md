# Motion and native mobile execution checklist

Persistent resume point for the 2027-01-01 assignment. Update after every task. Evidence is command output or test names, never intent.

## Next actionable task

Web motion tests: RTL, axe accessibility, reduced motion, screenshot/visual regression for the new patterns (`tests/browser/motion-patterns.spec.mjs`).

## Completed

| Task | Evidence | Commit |
| --- | --- | --- |
| Emil Kowalski suite installed (17 skills, MIT, `3ee2f06`) | `skills-lock.json`, `.agents/skills` | workspace |
| ui-ux-pro-max installed from `nextlevelbuilder/ui-ux-pro-max-skill` (MIT, `c5bf3c9`, Socket 0 alerts) | `.claude/skills/ui-ux-pro-max`, `scripts/search.py` run | workspace |
| Web motion tokens, patterns.css, behaviors/motion.ts | `npm test` 289 pass; 5 Chromium tests pass | dc7d792 |

## In progress

(none)

## Pending (in dependency order)

1. Finish web motion tests (RTL, a11y, reduced motion, screenshots, visual regression).
2. Qt/QML motion parity (`qml/Neetechs`, tests via WSL Debian + ctest).
3. Python/PySide6 parity (`python/neetechs_ui`, `py -3.12 -m unittest discover -s tests/python`).
4. Audit published npm / pip / APT packages; fix exports and packaging.
5. Interactive gallery (web first, then Qt, Android, iOS examples).
6. SwiftUI library (SPM) and Jetpack Compose library (Gradle/Maven) with generated tokens.
7. Neetechs_SDK Swift and Kotlin packages.
8. Vault Android (Kotlin/Compose), then Vault iOS source.
9. Consumer integration (Vault, Apply first).
10. Final qualification, docs, package candidates.

## Blocked

- iOS compile/device qualification: no macOS/Xcode on this machine. iOS source continues; qualification stays "blocked".
- Publishing/deployment: needs explicit owner authorization.
