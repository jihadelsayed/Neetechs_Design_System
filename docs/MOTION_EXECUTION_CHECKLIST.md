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
| Neetechs_SDK native cores: `packages/sdk-kotlin` (com.neetechs:sdk) and `packages/sdk-swift` (NeetechsSDK): OAuth code+PKCE S256 public client against the existing Django authorization server, structured errors, SecureStore seam, PushRouter | Kotlin 18 JVM tests, Swift 18 tests (Swift 6.1.2 on Linux) incl. RFC 7636 vector, state/redirect/expiry, single-flight refresh, sign-out racing refresh/sign-in, store failure. Three rounds of automated security review fixed. Device registration NOT included: backend has no mobile device endpoint | Neetechs_SDK 4c13639, 29244b5, 2b63ad5 |
| Android form fields: `NtSelectField`, `NtDateField`, `NtTimeField`, `NtImageTile`, `NtLoadingRows`; `NtDialog` can hold a field; `NtSegmentedControl(fill)` stacks options that do not fit in one line; list rows stop cutting text off above 1.3x text | 32 tests, 0 failed; seen in the Vault app on the emulator (English, Swedish 2x, Arabic light and dark, Arabic 2x). Swift equivalents not written | this commit |
| Android `NtCode`: a code to compare or copy, in whole groups, left to right in every language, half the columns when text is large | 33 tests, 0 failed; seen in the Vault app in English, Arabic and Swedish 2x. Swift equivalent not written | this commit |
| Vault Android preview `Neetechs_Vault/mobile-native/android`: vault-core (NVCR/NVKW on Tink+BouncyCastle), VaultStore with single-use approvals, Compose app | 16 JVM + Robolectric tests; records/envelopes produced by libsodium (PyNaCl) open in Kotlin; emulator run (create, lock, unlock, persistence, approval, reveal); FLAG_SECURE verified. Hardware Keystore/biometric unverified (emulator has none) | Neetechs_Vault 9c0e53e, 6ce301d, e9289c3, 2fd706c |

## In progress

(none)

## Pending (in dependency order)

1. Vault iOS (SwiftUI) source in `Neetechs_Vault/mobile-native/ios`: reuse the Swift VaultCore (needs Swift 6.2 to run its tests; 6.1.2 installed) and the `NeetechsUI` package; compile/device qualification blocked (no macOS).
2. Swift VaultCore byte interop with the Kotlin codec (needs Swift 6.2 toolchain).
3. Vault Android: DeviceApprover enrolment screen, Autofill service, Credential Manager provider (need device/emulator verification).
4. Gallery apps (Qt motion page, Android Compose, iOS SwiftUI); origin-aware NMenu, pill glide for QML/Python.
5. Consumer integration (Apply first): needs a qualified library consumption path; Apply and Browser not yet inspected.
6. Desktop tracker pointer (`Neetechs_Desktop/docs/NATIVE_ECOSYSTEM_V1_PLAN.md` has others' uncommitted changes: edit carefully) and SDK/Vault AGENTS.md pointers.
7. Final qualification report, package candidates, docs sync.

## Blocked

- SwiftUI view layer compile, snapshot and device qualification (Core logic is qualified on Linux only): no macOS/Xcode on this machine. iOS source continues; qualification stays "blocked".
- Publishing/deployment: needs explicit owner authorization.
