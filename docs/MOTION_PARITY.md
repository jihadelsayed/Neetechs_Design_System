# Motion parity matrix and skill provenance

Status as of 2027-01-01. Source-level only: nothing here is published, and no row is "qualified" without the evidence named in it.

## Design skills consulted

| Skill | Source | Status |
| --- | --- | --- |
| frontend-design | Anthropic plugin skill | Available in Claude Code (plugin listing). |
| interface-design | `~/.claude/skills/interface-design` | Installed, discoverable. |
| ui-ux-pro-max | not found locally | **Missing.** Not substituted; install needs owner-approved source. |
| Emil Kowalski suite (17 skills) | `github.com/emilkowalski/skills`, MIT, commit `3ee2f065beba5b627beba0217d79d17b9c2a8423` | Installed via `npx skills add emilkowalski/skill` (repo moved to `emilkowalski/skills`) into the workspace `.agents/skills`, symlinked for Claude Code. |

Consulted for the web increment: `emil-design-eng` (gate, tokens, reduced motion, interruption) and `gestures` (hold gestures are asymmetric: linear hold, fast ease-out cancel, timer not `transitionend`, cancel on leaving the box).

## Web (`@neetechs/ui`, source 0.5.0, unreleased additions)

Tokens: `--nt-ease-out-strong`, `--nt-ease-in-out-strong`, `--nt-duration-hold`, `--nt-duration-press`, `--nt-press-scale`, `--nt-squash-stretch`, `--nt-squash-flatten`, `--nt-overlay-scale-from`. Reduced motion sets every amount to 1 / 0.01ms.
CSS: `styles/animations/patterns.css`. Behaviors: `behaviors/motion.ts`.

| Pattern | Web | Qt/QML (APT) | Python | SwiftUI | Compose |
| --- | --- | --- | --- | --- | --- |
| Tap feedback | `.nt-tap` (tested) | `NButton.tapFeedback` (tested) | N/A (widget styles own press state) | planned | planned |
| Toggle squash | `.nt-switch--squash` (CSS, not browser-tested) | `NSwitch.squash` (tested) | N/A (native QCheckBox) | planned | planned |
| Hold to confirm | `ntCreateHoldToConfirm` (tested: cancel, slide-off, confirm once, AT click never confirms, keyboard) | `NHoldButton` (tested: cancel, move-off, confirm once, tap/Enter never confirm, keyboard hold, reduced-motion clock) | `HoldToConfirmButton` (tested) | planned | planned |
| Button to progress | `ntCreateActionButton` + `.nt-action` (tested: success only after resolve, error, cancel, no re-entry) | `NProgressButton.outcome` (tested: set only by the app) | `ActionButton` (tested) | planned | planned |
| Origin-aware overlay | `ntSetOverlayOrigin` + `.nt-origin` (not browser-tested) | gap | gap | planned | planned |
| Search expand | `ntCreateSearchExpand` + `.nt-search-expand` (tested) | `NSearchExpand` (tested) | `SearchExpand` (tested) | planned | planned |
| Pill glide | `ntCreateSelectionIndicator` (pre-existing) | gap | gap | planned | planned |
| Skeleton handoff | `ntHandoffSkeleton` + `.nt-handoff` (not browser-tested) | `NSkeletonHandoff` (tested) | `SkeletonHandoff` (tested) | planned | planned |
| Liquid heart | `.nt-heart` (CSS, opt-in, state from `aria-pressed` only) | `NFavoriteButton` (tested) | `FavoriteButton` (tested) | planned | planned |
| Magnetic / tilt | `ntCreateMagnetic`, `ntCreateTilt` (fine pointer + full motion only; inert on touch; inert-under-reduced tested) | N/A on touch, gap | gap | N/A | N/A |

Not yet started: accordion/expandable card transitions audit, dialog/drawer/toast/tooltip motion review against the skills, shared element transitions, gesture-driven transitions, gallery page, visual regression screenshots, RTL browser tests for the new patterns, CPU/memory measurements.

## Evidence

- `npm test` (token, a11y, RTL, architecture, state, responsive, content, build, docs, API, types, 289 unit tests): pass.
- `tests/browser/motion-patterns.spec.mjs` (5 Chromium tests): pass.
- Qt/QML: WSL Debian `ctest` 30/30 pass (89 QML cases incl. `tst_hold`, `tst_motionparity`). Source only; not in an APT package until the next release.
- Python/PySide6: `py -3.12 -m unittest discover -s tests/python` 25 pass (incl. 11 motion tests and a CSS/QML constant-parity test).
- SwiftUI, Compose, devices, simulators: no evidence yet.

## Distribution audit (2027-01-01)

| Channel | Published | Local candidate | Evidence |
| --- | --- | --- | --- |
| npm `@neetechs/ui` | 0.4.3 per NATIVE_STATUS (not re-queried) | 0.5.0 source + motion additions | `npm test` 289 pass; `check:api` baseline records additions, no removals |
| pip `neetechs-ui` | 0.1.0 (PyPI, queried) | 0.1.1.dev1 wheel with `motion`, 5 controls | clean venv: 0.1.0 has no `motion`; upgrade to wheel imports all controls (`-I`, offscreen) |
| APT `neetechs-ui-qml/-dev/-appearance` | 0.1.0-1 on packages.neetechs.com (apt policy) | 0.1.9-1 amd64 built in WSL Debian | DEB contains the 4 new QML files; `apt-get -s` upgrade 0.1.8-1 → 0.1.9-1 resolves; no real `apt install`, no arm64 |

Nothing was published. The public APT repo still serves 0.1.0-1, so none of the QML additions are available to APT consumers until the owner authorizes publishing.
- Not done in QML: origin-aware NMenu, pill glide, magnetic/tilt (N/A on touch; low value on desktop), shared-element transitions.
