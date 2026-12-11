# Configurable header

The configurable header is a layer over the [unified global header](unified-header.md).
It uses the same `ntRenderHeader` renderer, `ntMountHeader` controller and
`nt-header` stylesheet. It adds variants, region control, branding modes,
search, help, settings, slot outlets and extra session states, and takes its
menus from the [navigation engine](navigation.md). Existing `NtHeaderConfig`
objects render exactly as before.

## Basic installation

```ts
import { ntCreateHeaderConfig, ntMountHeader, ntRenderHeader } from '@neetechs/ui';
import '@neetechs/ui/styles.css';

const config = ntCreateHeaderConfig(); // Neetechs brand, dashboard variant, sticky
const html = ntRenderHeader(config!);   // server
ntMountHeader(document.querySelector('#site-header')!, config!); // browser
```

`ntCreateHeaderConfig(options, content)` returns `null` when `enabled: false`.
Angular applications use `<neetechs-header>` from `@neetechs/angular/header`
instead (see that package's README).

## Configuration reference

`ntCreateHeaderConfig(options, content)` takes two arguments:

- **`options`:** developer configuration. Every field is optional:

| Option | Default | Notes |
| --- | --- | --- |
| `id` | `'nt-header'` | Stable, unique in the document, identical on server and client. |
| `enabled` | `true` | `false` returns `null`. |
| `variant` | `'dashboard'` | See variants. |
| `position` | variant preset | `static`, `sticky`, `fixed` or `embedded` (inside the app shell). |
| `branding` | Neetechs brand | See branding. |
| `menuMode`, `menus` | engine default | Passed to the navigation engine with `ntHeaderNavigationRegion`. |
| `features` | all on | Turning a feature off removes its content. |
| `regions` | variant preset | `brand`, `navigation`, `search`, `actions`, `account`: `false` removes the region. |
| `labels` | `NT_HEADER_DEFAULT_LABELS` (English) | Localized applications pass their own. |
| `direction` | none | `'rtl'` or `'ltr'`. |

- **`content`:** runtime data from the application: `navigation`, `account`,
  `appearance`, `language`, `notifications`, `appSwitcher`, `search`, `help`,
  `settings`, `actions` and `slots`. The builder never invents content. A
  feature that is on but has no content renders nothing. The one exception is
  `features.authentication: true` with no account, which renders the loading
  state rather than guessing guest or authenticated.

## Default, standard and customized headers

```ts
import { ntCreateHeaderConfig, ntHeaderNavigationRegion, ntRenderHeader } from '@neetechs/ui';
import { ntCreateNavigation, ntToHeaderNavigation } from '@neetechs/ui/navigation';

// Minimal
const minimal = ntCreateHeaderConfig({ variant: 'minimal' });

// Standard: application menus appended to the platform menus
const options = {
  branding: { name: 'My Application', logo: '/assets/logo.svg', homeRoute: '/' },
  menuMode: 'append' as const,
  menus: [{ id: 'products', label: 'Products', children: [{ id: 'editor', label: 'Editor', route: '/editor' }] }],
};
const nav = ntCreateNavigation({ regions: { header: ntHeaderNavigationRegion(options, platformMenus) }, currentPath: location.pathname });
const standard = ntCreateHeaderConfig(options, { navigation: ntToHeaderNavigation(nav.region('header').items), account });

// Customized: regions, features and slot outlets
const custom = ntCreateHeaderConfig(
  { variant: 'custom', regions: { search: true }, features: { notifications: false, help: true } },
  {
    navigation: ntToHeaderNavigation(nav.region('header').items),
    search: { kind: 'form', label: 'Search', href: '/search', param: 'q', placeholder: 'Search projects' },
    help: { kind: 'group', id: 'help', label: 'Help', children: [{ kind: 'link', id: 'docs', label: 'Documentation', href: '/docs' }] },
    settings: { kind: 'link', id: 'settings', label: 'Settings', href: '/settings', internal: true },
    slots: { outlets: { actions: 'append', account: 'replace' } },
  },
);
```

## Branding

| Field | Effect |
| --- | --- |
| `name`, `subtitle` | Application name and subtitle. Long names truncate without overflow. |
| `logo` | Logo URL. Omitted: the Neetechs logo, while platform branding is shown. `null`: no logo. |
| `logoVariants` | `{ light, dark, 'high-contrast' }` URLs. The active theme's logo is shown, and themes without a variant use `logo`. |
| `logoWidth`, `logoHeight` | Intrinsic size, so the header does not shift while the image loads. |
| `logoSize` | `sm`, `md` (default), `lg` or `xl`, from the icon size scale. |
| `display` | `full` (default), `logo` (the name stays available to screen readers) or `text`. |
| `homeRoute` | Brand link. Paths starting with `/` go through the application router. |
| `showNeetechsBrand` | Default `true`. Shows a "Neetechs" platform label beside a custom application name. |

## Menus and nested submenus

Header menus are an ordinary navigation region. `ntHeaderNavigationRegion`
turns `menuMode` and `menus` into the region configuration, and the engine
handles composition, validation, routing, permissions and active state.
`ntToHeaderNavigation` converts the region into header items:

- A top-level group becomes a dropdown.
- A nested group becomes a labelled section in that dropdown, and in the mobile drawer.
- Badges and new-tab links carry over.

The header itself contains no menu logic.

## Variants

All variants use one renderer and one stylesheet. A variant is a preset that
sets which regions show by default, the default position and the
`nt-header--<variant>` modifier.

| Variant | Regions | Position |
| --- | --- | --- |
| `dashboard` | all | sticky |
| `public` | all except search | static |
| `minimal` | brand, account | static |
| `auth` | brand, actions (theme and language) | static |
| `transparent` | as public, with no surface or border, for a landing-page hero | static |
| `compact` | all, shorter | sticky |
| `custom` | all, content decides | static |

## Features

`search`, `themeSwitcher`, `languageSelector`, `notifications`, `appSwitcher`,
`authentication`, `help`, `settings` and `actions` are all on by default.

- **Search.** It is either `{ kind: 'action' }`, a button the host handles (for example a command palette, with an optional shortcut hint), or `{ kind: 'form' }`, a GET search form.
- **Theme and language menus.** These are `NtHeaderChoiceMenu` values. Build them with `ntCreateHeaderPreference`, or in Angular get the theme menu from the appearance service.
- **Platform actions.** Every platform action reports through `onAction`; the header never performs one.

## Custom component slots

`content.slots.outlets` adds an empty `<div class="nt-header__slot" data-nt-header-slot="…">`
to a region:

- `'append'` keeps the region's default content.
- `'replace'` renders only the slot.

Frameworks place their own components in it, and the slot is `display: contents`,
so injected content takes part in the header layout. `ntMountHeader` moves
slot content into the new markup on every update, never recreating it.

## Authentication presentation

The account area shows the `NtHeaderAccount` the application supplies:

| State | Presentation |
| --- | --- |
| `loading` | Skeleton with an accessible status label. No sign-in buttons flash. |
| `guest` | Account menu with the supplied items (sign in, register). |
| `authenticated` | Avatar, name, optional email, `detail` and `subscription` badge, and the supplied items (MyAccount, settings, sign-out). |
| `unavailable` | Warning icon and the supplied message, for example a retry action. Must not claim an HTTP status. |
| `expired` | Warning icon and the supplied message, for example sign in again. No identity is shown. |

`ntCreateHeaderAccount` builds these from your existing session snapshot. The
header never reads tokens or decides who is signed in.

## Responsive behavior

- **Desktop:** horizontal navigation, full branding, search and actions.
- **Tablet (64rem and below):** the search region moves into the drawer, the navigation collapses into the menu button, and action labels compact.
- **Phone:** a hamburger opens an accessible drawer. The drawer holds search, the menus with expandable sections, actions, preferences, notifications and the account.
- Long names and labels truncate or wrap without horizontal overflow at 360px and wider.
- Controls meet the touch target size.

## Theme integration and RTL

The header uses semantic tokens only, so it follows light, dark,
high-contrast and custom themes, and forced colors. Dropdowns use the
centralized z-index scale: the header sits at `--nt-z-header`, and the drawer
and overlays above it. Set `direction: 'rtl'` or `dir="rtl"` on the document;
alignment, chevrons and panel placement mirror. Reduced motion turns off
header transitions.

## Migration from existing header configurations

- **Existing configurations.** `NtHeaderConfig` objects keep rendering byte for byte: no variant class, and the drawer is always present.
- **New fields.** All are optional: `variant`, `regions`, `search`, `help`, `settings`, `slots.outlets`, the brand display and logo fields, entry badges and `newTab`, group `sections`, and the `unavailable` and `expired` account states.
- **Applications that build `navigation` by hand.** They can move their menus into the navigation engine with `ntFromHeaderNavigation`, then render with `ntToHeaderNavigation`.
- **Hand-written header markup.** Replace it with `ntCreateHeaderConfig` defaults first, then add options.
