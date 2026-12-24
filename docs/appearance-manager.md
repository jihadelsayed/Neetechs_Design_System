# Appearance manager

`createAppearanceManager` is the one place an application configures and
changes appearance: theme, custom themes, high contrast, accent, density,
brand colors and corner style. It is built on the shared appearance
controller (see [appearance-and-theming.md](appearance-and-theming.md)), so
the MyAccount preference, the `nt_theme` cookie and the
`nt_appearance_preference` cache keep working unchanged. The manager adds
configuration, validation, custom theme registration, branding and an
optional per-application record.

The manager is framework-free. Angular applications use the
`@neetechs/angular/appearance` adapter, which wraps the same manager (see
[Angular](#angular)).

## Configuration

```ts
import { createAppearanceManager } from '@neetechs/ui/appearance';

const appearance = createAppearanceManager({
  theme: 'system',                 // system | light | dark | high-contrast | a registered custom id
  allowThemeSwitching: true,       // false locks the theme and hides switchers
  availableThemes: ['system', 'light', 'dark', 'high-contrast', 'ocean'],
  themes: [
    { id: 'ocean', label: 'Ocean', base: 'dark', tokens: { '--nt-bg-app': '#06121f' } },
  ],
  accent: 'purple',
  density: 'comfortable',
  branding: {
    primaryColor: '#0f766e',
    accentColor: '#b45309',
    fontFamily: 'Inter, system-ui, sans-serif',
    borderRadius: 'medium',        // none | small | medium | large
  },
  persistence: { enabled: true, storageKey: 'nt_appearance_selection' },
});

appearance.initialize();
```

The roadmap shape `appearance: { theme, allowThemeSwitching, availableThemes,
branding: { primaryColor, accentColor, fontFamily, borderRadius }, density,
persistence: { enabled, storageKey } }` maps one to one onto this
configuration. The additions are `themes` (custom theme definitions),
`accent`, `branding.primaryContrastColor`, `branding.headingFontFamily` and
`persistence.storage` (see [Storage](#storage)).

## Resolution and precedence

1. The user's stored preference (MyAccount, then the `nt_theme` cookie, then
   the shared cache) wins over configuration. Configuration is the default
   for users who have not chosen.
2. With `allowThemeSwitching: false`, or when the stored choice is not in
   `availableThemes`, the configured theme applies.
3. On the page, precedence is: forced colors, then high contrast, then the
   custom theme, then brand colors, then the accent preset, then the base
   theme. Custom theme tokens and brand colors are withheld whenever high
   contrast is active, whether the user chose it or the system asks for it.

Selecting `high-contrast` sets the shared preference's `highContrast: true`;
selecting any other theme returns high contrast to `'system'`. A custom theme
is stored as its base theme in the shared preference, so other Neetechs
applications that do not know the custom theme show its base.

## Validation and fallback

The manager never throws on configuration. `getIssues()` returns what it
rejected and why; every rejected value falls back to the documented default.

| Input | Rule |
| --- | --- |
| Custom theme id | `^[a-z][a-z0-9-]{0,39}$`, not a built-in name |
| Theme tokens | `--nt-*` names only, at most 200; brand input tokens (`--nt-brand-*`) are rejected; primitive tokens produce a warning |
| Token and font values | At most 200 characters; none of `;` `{` `}` `<` `>` `\` `"` `&` `@` or `javascript:`; the only CSS functions allowed are color functions (`rgb`, `hsl`, `oklch`, `color-mix` and similar), `var` and math functions (`calc`, `min`, `max`, `clamp`). Anything that can load a resource (`url`, `image-set`, `cross-fade`) is rejected. Quote font names with single quotes |
| Colors | Parsed as hex, `rgb()` or `hsl()`; unparseable colors are rejected |
| Theme, accent, density | Unknown values fall back to `system`, `purple`, `comfortable` |

Tokens are applied through CSSOM (`style.setProperty`), never by writing
markup, so values cannot escape their declaration. `ntCheckBrandContrast`
reports when a brand primary color fails WCAG 4.5:1 for text or 3:1 for
non-text against either theme. The manager applies the color and reports a
warning; deciding whether to ship it is the application's call.

## API

```ts
import { createAppearanceManager } from '@neetechs/ui/appearance';

const appearance = createAppearanceManager({ theme: 'system' });
appearance.initialize();

appearance.setTheme('dark');          // false if locked or unavailable
appearance.setAccent('green');
appearance.setDensity('compact');
appearance.setReducedMotion('system');
appearance.setBranding({ primaryColor: '#7c3aed' });
appearance.registerTheme({ id: 'forest', label: 'Forest', base: 'light', tokens: { '--nt-bg-app': '#f3f7f2' } });
appearance.unregisterTheme('forest');

const state = appearance.getState();   // theme, appearance, customTheme, branding, allowThemeSwitching, availableThemes
const stop = appearance.subscribe((next) => console.info(next.theme));
appearance.reset();                    // configured defaults; clears stored choices
stop();
appearance.destroy();
```

`setBranding(branding, { persist: false })` applies colors for the session
without storing them, for example while a user tries colors in a preview.

## Storage

| Adapter | Use |
| --- | --- |
| `ntGetLocalAppearanceStorage()` | Default in browsers: `localStorage`, or `null` when unavailable (private mode, blocked storage) |
| `ntCreateMemoryAppearanceStorage()` | Tests, embedded views, and sessions that must not persist |
| Application-provided | Any object with `getItem`, `setItem`, `removeItem` (for example a wrapper over the application's own settings store) |
| MyAccount | Theme, accent, density, motion and contrast already sync through MyAccount and the `nt_theme` cookie. Custom theme and brand selections are per application and are not sent to MyAccount; no backend endpoint stores them. |

```ts
import { createAppearanceManager, ntCreateMemoryAppearanceStorage } from '@neetechs/ui/appearance';

const appearance = createAppearanceManager({
  persistence: { storage: ntCreateMemoryAppearanceStorage() },
});
```

The per-application record holds only `{ version, customTheme, branding }`.
`persistence.enabled: false` stops the manager writing it.

## Controls

Every control renders accessible markup from the manager state and is wired by
`ntMountAppearanceControls`, which listens to native `change` events, keeps
checked states in sync, and restores focus after re-rendering.

```ts
import { createAppearanceManager, ntMountAppearanceControls, ntRenderThemeMenu } from '@neetechs/ui/appearance';

const appearance = createAppearanceManager({ theme: 'system' });
appearance.initialize();

const host = document.querySelector<HTMLElement>('#appearance-settings');
if (host) ntMountAppearanceControls(host, appearance, { sections: ['theme-cards', 'density', 'accent', 'preview', 'reset'] });

const toolbar = document.querySelector<HTMLElement>('#appearance-toolbar');
if (toolbar) ntMountAppearanceControls(toolbar, appearance, { render: ntRenderThemeMenu, idPrefix: 'toolbar' });
```

| Renderer | Pattern |
| --- | --- |
| `ntRenderThemeSwitcher` | Segmented radio group (arrow keys move and select) |
| `ntRenderThemeCards` | Choice cards with a live preview of each theme |
| `ntRenderThemeMenu` | Compact `menuitemradio` dropdown for toolbars |
| `ntRenderDensitySelector` | Compact, comfortable, spacious |
| `ntRenderAccentSelector` | Accent presets; each swatch previews itself |
| `ntRenderBrandColorControls` | Native color inputs with a contrast status message |
| `ntRenderAppearancePreview` | Inert sample of the current appearance |
| `ntRenderAppearanceReset` | Restores configured defaults |
| `ntRenderAppearancePanel` | Any ordered combination of the above |

Theme switchers render nothing when the theme is locked. Labels default to
English; pass `labels` to translate. The unified header can show the same
choices through `ntAppearanceHeaderMenu(state, label)` and route its actions
with `ntHandleAppearanceHeaderAction(manager, action)`.

The panel layout uses `.nt-appearance-panel`, `.nt-appearance-control` and the
existing segmented control, choice card and dropdown patterns, so it follows
density, RTL, forced colors and reduced motion like the rest of the library.

## Server rendering and first paint

`ntRenderAppearanceRoot(config, { preference })` returns the `<html>`
attributes and inline style for a request without touching `window`. Pass the
preference read from the request cookie (`ntReadAppearanceCookie`) when there
is one.

```ts
import { ntReadAppearanceCookie, ntRenderAppearanceRoot } from '@neetechs/ui/appearance';

const preference = ntReadAppearanceCookie('nt_theme=dark');
const root = ntRenderAppearanceRoot({ theme: 'system', branding: { primaryColor: '#0f766e' } }, { preference });
// root.attributes → data-nt-theme, data-nt-accent, data-nt-brand, ...
// root.style      → '--nt-brand-primary: #0f766e'
```

For static pages, `ntAppearanceBootstrapScript({ themes, branding })` returns an
inline script for `<head>` that applies the stored custom theme and branding
before first paint, in addition to the base preference.

## Angular

```ts
// app.config.ts
import { provideNeetechsAppearance } from '@neetechs/angular/appearance';

export const appConfig = {
  providers: [provideNeetechsAppearance({ theme: 'system', density: 'comfortable' })],
};
```

`NeetechsAppearanceService` exposes `state` (a signal) and `state$` (an
observable) and delegates every change to the manager. Standalone components:
`neetechs-theme-switcher` (`variant`: `segmented`, `cards` or `menu`),
`neetechs-density-selector`, `neetechs-accent-selector`,
`neetechs-brand-color-controls`, `neetechs-appearance-preview`,
`neetechs-appearance-reset`, `neetechs-appearance-panel` and
`neetechs-appearance-icon`. On the server the adapter renders the appearance
onto `<html>` from configuration and `serverPreference`, and never reads
browser storage. `@neetechs/ui` is an optional peer of `@neetechs/angular`:
the root `@neetechs/angular` entry does not import it.

## Not covered

- Per-theme logos are part of the header brand configuration (roadmap
  Phase 5), not of the manager.
- Custom themes and brand colors are not synchronized across applications;
  MyAccount stores only the shared preference.
