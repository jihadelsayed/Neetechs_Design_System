---
name: neetechs-design-system
description: Use @neetechs/ui correctly when building or restyling a Neetechs interface, or when changing this library - tokens, themes, accents, components and checks.
---

# Neetechs design system

This repository is public: keep private product details out of it.

## Using it in an application

* Consume semantic `--nt-*` tokens and `nt-` classes. No copied hex values or primitive palette
  tokens.
* Theme, accent and density come from the shared appearance controller
  (`docs/appearance-and-theming.md`). Do not override a person's saved choice.
* The library default accent is purple; orange, blue, green and neutral are also supported
  (`docs/brand-palette.md`). A product with its own identity sets it through the accent
  contract, not through per-component colors.
* Cover loading, empty, error and disabled states; wording follows
  `docs/content-and-terminology.md`.
* Native desktop applications cannot load the CSS. They map the same roles (action, focus,
  success, warning, danger, surfaces) in one theme module of their own.

## Changing the library

Follow the component and token rules in `docs/component-guidelines.md` and
`docs/design-token-contract.md`: semantic tokens only, defined in dark, light and
high-contrast, `nt-` BEM names, visible focus and reduced-motion support.

Run the checks that match the change: `npm run check:tokens`, `check:a11y`, `check:states`,
`check:responsive`, `check:rtl`.
