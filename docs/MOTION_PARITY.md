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
| Tap feedback | `.nt-tap` (tested) | gap | gap | planned | planned |
| Toggle squash | `.nt-switch--squash` (CSS, not browser-tested) | gap | gap | planned | planned |
| Hold to confirm | `ntCreateHoldToConfirm` (tested: cancel, slide-off, confirm once, AT click never confirms, keyboard) | gap | gap | planned | planned |
| Button to progress | `ntCreateActionButton` + `.nt-action` (tested: success only after resolve, error, cancel, no re-entry) | `NProgressButton` exists (0.1.3) | gap | planned | planned |
| Origin-aware overlay | `ntSetOverlayOrigin` + `.nt-origin` (not browser-tested) | gap | gap | planned | planned |
| Search expand | `ntCreateSearchExpand` + `.nt-search-expand` (tested) | gap | gap | planned | planned |
| Pill glide | `ntCreateSelectionIndicator` (pre-existing) | gap | gap | planned | planned |
| Skeleton handoff | `ntHandoffSkeleton` + `.nt-handoff` (not browser-tested) | gap | gap | planned | planned |
| Liquid heart | `.nt-heart` (CSS, opt-in, state from `aria-pressed` only) | gap | gap | planned | planned |
| Magnetic / tilt | `ntCreateMagnetic`, `ntCreateTilt` (fine pointer + full motion only; inert on touch; inert-under-reduced tested) | N/A on touch, gap | gap | N/A | N/A |

Not yet started: accordion/expandable card transitions audit, dialog/drawer/toast/tooltip motion review against the skills, shared element transitions, gesture-driven transitions, gallery page, visual regression screenshots, RTL browser tests for the new patterns, CPU/memory measurements.

## Evidence

- `npm test` (token, a11y, RTL, architecture, state, responsive, content, build, docs, API, types, 289 unit tests): pass.
- `tests/browser/motion-patterns.spec.mjs` (5 Chromium tests): pass.
- APT, pip, SwiftUI, Compose, devices, simulators: no evidence yet.
