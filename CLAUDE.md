# Development instructions

## Owner update — optional release automation

Maintain GitHub Actions compatibility and local release scripts. This permits authoring and maintaining workflows, not running them. Keep all release workflows manual-only by default; use `[skip ci]` on routine commits. Do not dispatch Actions, publish packages, deploy or change repository visibility without explicit owner authorization. Follow [release automation](docs/RELEASE_AUTOMATION.md). This clarifies earlier no-Actions instructions: avoid consuming Actions minutes, not support for Actions.

## Active owner direction — universal Design System (library first)

Read the [canonical universal UI roadmap](https://github.com/jihadelsayed/Neetechs_Design_System/blob/main/docs/UNIVERSAL_DESIGN_SYSTEM_PLAN.md) before any shared UI work. This repository owns the reusable UI library. Start DS-001 and continue DS-002–010; coordinate Environment extraction and preserve existing npm contracts. This supersedes conflicting app-local UI ownership instructions only; all security, scope, testing, and release safeguards remain. Coordinate active agents; do not overwrite local changes, copy incompatible licensed code or publish/deploy automatically. Work on main with [skip ci].


