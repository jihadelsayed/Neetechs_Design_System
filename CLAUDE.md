# Development instructions

## Owner update — optional release automation

Maintain GitHub Actions compatibility and local release scripts. This permits authoring and maintaining workflows, not running them. Keep all release workflows manual-only by default; use `[skip ci]` on routine commits. Do not dispatch Actions, publish packages, deploy or change repository visibility without explicit owner authorization. Follow [release automation](docs/RELEASE_AUTOMATION.md). This clarifies earlier no-Actions instructions: avoid consuming Actions minutes, not support for Actions.

## Active owner direction — universal Design System (library first)

Read the [canonical universal UI roadmap](https://github.com/jihadelsayed/Neetechs_Design_System/blob/main/docs/UNIVERSAL_DESIGN_SYSTEM_PLAN.md) before any shared UI work. This repository owns the reusable UI library. Start DS-001 and continue DS-002–010; coordinate Environment extraction and preserve existing npm contracts. This supersedes conflicting app-local UI ownership instructions only; all security, scope, testing, and release safeguards remain. Coordinate active agents; do not overwrite local changes, copy incompatible licensed code or publish/deploy automatically. Work on main with [skip ci].

## Continuous execution — active owner directive

For the active ecosystem completion assignment, read the [continuous execution policy](https://github.com/jihadelsayed/Neetechs_Desktop/blob/main/docs/CONTINUOUS_EXECUTION.md) and [canonical execution tracker](https://github.com/jihadelsayed/Neetechs_Desktop/blob/main/docs/NATIVE_ECOSYSTEM_V1_PLAN.md). In the local workspace these are under `Neetechs_Desktop/docs/`. Resume the next unfinished actionable gate; implement, test, fix, integrate, commit, record evidence and immediately continue without waiting for another "next" message. Do not stop at an intermediate milestone or because an unrelated task is blocked. The coordinating agent may delegate independent work with explicit ownership and bounded parallelism; individual agents remain within their assigned scope. Persist the next concrete task and actual test state before unavoidable context/session limits, then resume from that checkpoint. Preserve existing product-specific instructions, security and release gates, local changes, library-first design rules, main/[skip ci], and explicit authorization boundaries. This directive does not expand a narrower owner request or override an explicit stop.
