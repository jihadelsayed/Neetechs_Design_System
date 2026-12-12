# Overlays

Every overlay is built on `ntCreateOverlay` (`src/behaviors/overlay.ts`), which
keeps one document-wide stack. The z-index scale is in [layering.md](layering.md).
Gallery: `tests/pages/overlays.html`; tests: `tests/browser/overlays.spec.mjs`.

| Overlay | Behavior | Modal | Escape |
| --- | --- | --- | --- |
| Dialog | `ntCreateDialog` | yes | closes it when it is on top |
| Drawer | `ntCreateDrawer` | yes (or navigation region) | same |
| Command palette | `ntCreateCommandPalette` | yes (wraps a dialog) | same |
| Popover | `ntCreatePopover` | no | same |
| Menu / dropdown | `ntCreateMenu` | no | same |
| Submenu | `ntCreateSubmenu` | no | closes only that level |
| Tooltip | `ntCreateTooltip` | no | closes the tooltip first |

## Stack rules

- **Escape closes only the top layer.** Dismissing a popover opened from a
  dialog opened from a drawer takes three presses, and each one returns focus
  to the control that opened that layer.
- **Scroll lock is reference-counted.** Closing a dialog over a drawer keeps the
  page locked; closing the last modal restores the original `overflow`.
- **Isolation stacks.** A modal makes everything outside itself `inert`. A modal
  opened from inside another modal lifts the lower modal's lock on the branch
  that contains it (and restores it on close), so the nested modal stays
  interactive while the layers beneath remain unreachable. Previously a dialog
  whose backdrop was a sibling of an open drawer was itself inert.
- **Tab stays in the top modal** (focus traps are stacked too).
- Layers use the named `--nt-z-*` tokens only; the backdrop of a layer sits one
  step below it.

## Submenus

```html
<div class="nt-dropdown__content nt-menu" id="menu" hidden>
  <div class="nt-menu__submenu-host" role="none">
    <button class="nt-menu__item" id="share" type="button">
      <span>Share</span><span class="nt-menu__submenu-indicator" aria-hidden="true"></span>
    </button>
    <div class="nt-menu nt-menu__submenu" aria-labelledby="share" hidden>…items…</div>
  </div>
</div>
```

```ts
const menu = ntCreateMenu({ trigger, content });
ntCreateSubmenu({ item: share, content: submenu, menu });
```

- The inline-end arrow, Enter or Space opens a submenu and focuses its first
  item; the inline-start arrow or Escape closes just that level and returns
  focus to its parent item. The arrows swap in RTL and the submenu opens on the
  inline-end side, flipping when it would leave the viewport.
- Hovering opens it after `hoverDelay` (200 ms); moving to another parent item
  closes it. Clicking a submenu parent never closes the menu; choosing a leaf
  closes the whole menu; clicking outside closes everything (pass `menu`).
- Submenus nest to any depth. `ntGetEnabledItems` and the menu's type-ahead
  now ignore items that belong to a nested menu.
- A menu with submenus does not scroll (a scroll container would clip them):
  keep it short.

## Command palette

```ts
ntCreateCommandPalette({
  dialog, backdrop, input, list, trigger,
  commands: [{ id: 'new-invoice', label: 'New invoice', group: 'Create', shortcut: 'N' }],
  onRun: (command) => registry[command.id]?.(),
});
```

A modal dialog around an ARIA 1.2 combobox: focus stays in the input, Up and
Down move the highlight (`aria-activedescendant`, wrapping, skipping disabled
commands), Enter runs and closes, Escape closes and restores focus; Ctrl/Cmd+K
toggles it unless `globalShortcut: false`. Filtering matches label,
description, group and keywords. Result counts and "no results" are announced
through a status region. Commands are plain data: `onRun` receives the chosen
command and the application maps its `id` to a registered callback. Nothing is
evaluated and labels are inserted as text.

## Tooltip

`ntCreateTooltip({ trigger, content })` follows WCAG 1.4.13: it appears on hover
(after `showDelay`) and on keyboard focus, stays open while the pointer moves
onto it (hoverable; the tooltip now accepts pointer events), and Escape
dismisses it without moving focus. The trigger gets `aria-describedby`. The
tooltip flips between top and bottom and is shifted horizontally to stay inside
the viewport. Tooltips hold text only; use a popover for interactive content.

## Notification center

`.nt-notification-center` is a pattern (static markup), covered by the gallery.
Muted text on unread items now uses `--nt-text-secondary` (the muted token was
4.39:1 on the accent tint in the light theme).
