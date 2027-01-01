# Web ecosystem migration

One design system, one shared component architecture, many configurable app
structures. This file is the tracker: what each repository is, how far it has
moved, what blocks it and how to continue. Component usage lives in
[component-usage.md](component-usage.md); colours in
[brand-palette.md](brand-palette.md).

## Ownership

| Package | Owns |
| --- | --- |
| `@neetechs/ui` | Tokens, themes, CSS components, shell, header, sidebar, language menu and footer renderers |
| `@neetechs/angular` | Angular adapters for those renderers, navigation service, appearance service |
| `@neetechs/sdk` | API clients and platform contracts |
| `@neetechs/auth` | Sign-in, tokens and session. Not part of the redesign |
| The application | Routes, menu definitions, permissions, business logic, product screens |

A reusable visual problem is fixed in `@neetechs/ui`, never with a permanent
override in one application.

## Published versions

| Package | npm version |
| --- | --- |
| @neetechs/ui | 0.5.0 |
| @neetechs/angular | 0.2.1 |
| @neetechs/sdk | 0.2.1 |
| @neetechs/cli | 0.2.1 |

## Website dependency upgrade, 2026-12-24

25 successful, 0 skipped, and 1 failed.
Manifest and lockfile versions were verified on main. Builds, tests, and runtime
verification were not performed.

Package names below use the @neetechs scope. The versions shown are direct
dependency pins. The Angular adapter also resolves SDK 0.2.1 transitively in
apps that already use the adapter. The @neetechs/auth dependency was preserved.

| Repository or app path | Previous versions | Updated versions | Lockfile | Blocker |
| --- | --- | --- | --- | --- |
| Neetechs_Frontend | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Apply | ui 0.4.3, angular 0.2.0, sdk 0.2.0, cli 0.2.0 | ui 0.5.0, angular 0.2.1, sdk 0.2.1, cli 0.2.1 | Updated and verified | — |
| Neetechs_Myaccount | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Accounts | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Billing | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Vault | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Developer | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Pay | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Analytics | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Connect | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_devices | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Cloud/frontend | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Companies | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Calendar | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_AI | ui 0.4.3 | ui 0.5.0 | Updated and verified | — |
| Neetechs_Tools | ui 0.4.3 | ui 0.5.0 | Updated and verified | — |
| Neetechs_Proof | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Boost | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Phone | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_DaySlice | ui 0.4.3 | ui 0.5.0 | Updated and verified | — |
| Neetechs_BrandKit | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_ticket | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Agent | ui 0.4.3, angular 0.2.0 | ui 0.5.0, angular 0.2.1 | Updated and verified | — |
| Neetechs_Data | ui 0.4.3 | — | Unchanged after failed attempt | npm ERESOLVE. @angular/animations@14.2.4 requires @angular/core@14.2.4, while the app resolves @angular/core@14.3.0 from ^14.3.0. |
| Neetechs_Resume | ui 0.4.3 | ui 0.5.0 | Updated and verified | — |
| Neetechs_SDK/docs/website | ui 0.4.2, angular 0.1.0, sdk 0.1.0, cli 0.1.0 | ui 0.5.0, angular 0.2.1, sdk 0.2.1, cli 0.2.1 | Updated and verified | — |

## Website package qualification, 2026-12-24

The npm registry versions and tarball integrity values matched the migrated
locks for UI 0.5.0 and Angular adapter, SDK and CLI 0.2.1. Qualification
used isolated copies of main and production builds. Dependency setup used strict
lockfile installs or lock-checked existing dependencies with verified npm tarballs.
The 25-site batch and the separate Neetechs_Data qualification are listed below.

22/26 production builds passed. 16/26 completed their listed test suites successfully. 12 app commits were confirmed on origin/main.

Browser checks used Chromium at 1440 and 390 px. The table records the locales
and controls observed. Browser requests to live services were blocked.
Authentication evidence comes from the existing fixtures. Live account
sign-in and authenticated cross-application journeys were not verified.
No deployment was run.

The isolated Django backend passed 17 authentication checks using an in-memory
database and synthetic accounts. The real localhost account endpoint returned
401 without a session and 200 for the synthetic authenticated request.

The shared Angular sidebar fix is on Neetechs_SDK main at d1da3c2775. The
regression reproduced before the fix and all 221 workspace tests passed after
it. The published Angular 0.2.1 tarball still contains the defect.
Developer qualification against the unpublished candidate is in progress.

| Repository or app path | Production build | Existing tests | Browser evidence | SSR | Main commit | Blocker |
| --- | --- | --- | --- | --- | --- | --- |
| Neetechs_Frontend | Pass | test pass, test:design pass, test:i18n pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | Pending | 26c78129de | — |
| Neetechs_Apply | Pass | test:ci pass, test:typecheck pass, test:queue pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | pass | 0297606ceb | Build warned about missing translations for sign-in callback messages. |
| Neetechs_Myaccount | Pass | test pass | 0/6 rendered, external navigation blocked | pass | e997216d00 | — |
| Neetechs_Accounts | Pass | test pass, test:theme pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened | Pending | bcc39357ed | — |
| Neetechs_Billing | Pass | test pass | 6/6 rendered, EN, AR RTL, SV, local navigation, external navigation blocked | blocked | Pending | SSR The operation was aborted due to timeout |
| Neetechs_Vault | Pass | test pass, test:e2e pass, test:foundation pass | 0/6 rendered, external navigation blocked | blocked | Pending | Initial E2E run passed 81/82. The failing desktop check passed twice on focused retry.. SSR server-rendered markup or locale did not verify |
| Neetechs_Developer | Pass | test failed | 5/6 rendered, EN, AR RTL, SV, mobile menu opened, smoke failed | client build | Pending | Published Angular 0.2.1 restores links on disabled sidebar routes. A published adapter fix is required.. test failed. Browser page.goto: Timeout 8000ms exceeded. |
| Neetechs_Pay | Pass | test pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | client build | 12dcd7672f | — |
| Neetechs_Analytics | Pass | test pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | client build | Local 212c4b80f0 | Git spawnSync git ETIMEDOUT |
| Neetechs_Connect | Pass | Pending | Pending | Pending | Pending | — |
| Neetechs_devices | Pending | Pending | Pending successful build | Pending | Pending | — |
| Neetechs_Cloud/frontend | Pass | test:operations pass, test:auth pass | 2/2 rendered, EN, mobile menu opened, local navigation | client build | dc34db22d4 | — |
| Neetechs_Companies | Pass | test pass | 0/6 rendered, external navigation blocked | blocked | Pending | SSR server-rendered markup or locale did not verify |
| Neetechs_Calendar | Pass | test pass, test:design pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | pass | 0b62b8086d | — |
| Neetechs_AI | Pass | test failed, test:design pass | 1/2 rendered, EN, smoke failed | client build | Pending | test Error: [vitest-pool]: Failed to start forks worker for test files C:/Users/jihad/AppData/Local/Temp/nt-qual-uZilTC/Neetechs_AI/src/features/actions/__tests__/approvedWriteQueu. Browser horizontal overflow by 50 px |
| Neetechs_Tools | Pass | test failed | Pending | Pending | Pending | test Error: [vitest-pool]: Failed to start forks worker for test files C:/Users/jihad/AppData/Local/Temp/nt-qual-uZilTC/Neetechs_Tools/src/shared/utilities/repository.test.ts. |
| Neetechs_Proof | Pass | Pending | Pending | Pending | Pending | — |
| Neetechs_Boost | Pending | Pending | Pending successful build | Pending | Pending | — |
| Neetechs_Phone | Pending | Pending | Pending successful build | Pending | Pending | — |
| Neetechs_DaySlice | Pending | Pending | Pending successful build | Pending | Pending | — |
| Neetechs_BrandKit | Pass | Pending | Pending | Pending | Pending | — |
| Neetechs_ticket | Pass | test pass | 6/6 rendered, EN, AR RTL, SV, mobile menu opened | pass | d23e8df320 | — |
| Neetechs_Agent | Pass | test pass | 0/6 rendered, external navigation blocked | pass | 868a754e9e | — |
| Neetechs_Data | Pass | test pass | 6/6 rendered, EN, AR RTL, SV | Pending | 52a5dfade5 | Arabic page copy falls back to English for some home content. |
| Neetechs_Resume | Pass | test pass, test:design pass | 2/2 rendered, EN | client build | d003363225 | — |
| Neetechs_SDK/docs/website | Pass | test pass, verify:packages pass, typecheck pass | 2/2 rendered, EN, AR RTL, SV, mobile menu opened, local navigation | client build | 17aa0d2ce3 | — |

Neetechs_Data resolved its peer conflict by aligning the Angular framework
packages to 14.3.0 within the existing major. Angular CLI, CDK and Material
retained their existing versions. The resulting lock resolves UI 0.5.0.

## Status

"Migrated" means header, sidebar where there is one, language menu, account menu
and footer come from the shared packages and the replaced local files are gone.

| Repository | Kind | Status | Evidence or blocker |
| --- | --- | --- | --- |

## Shared component migration exclusions

| Repositories | Reason |
| --- | --- |
| Bookmarks, Documents, Forms, Browser, Bridge, Core, Desktop, Apply_Agent, Environment, OS | Native or desktop software |
| Backend, Security, MVC, Automation | Backend or infrastructure |
| AivoBlock, Mobile, Restaurant, Neetechs | Not a web application, or no code yet |
| Resume, Data, Policies | Angular 14 or 15 is outside the Angular adapter peer range `^20.1.0` |
| fix, DaySlice | Angular 19 and 21 are outside the Angular adapter peer range `^20.1.0` |
| `*-package-prep`, `*-package-main`, `*-qualification` | Working copies of repositories already listed |
| jihad-portfolio, sydfix.se, coursework | Not Neetechs products |

## Migrating an application

1. Record tests, build size and screenshots.
2. Define the menu once and pass it to `<neetechs-sidebar>` or the header navigation.
3. Put `<neetechs-header>`, `<neetechs-sidebar>` and `<neetechs-footer>` directly inside `<neetechs-app-shell>`. A wrapper component hides them from the shell.
4. Keep saved preferences: move an old collapse key to `nt-sidebar:<id>:collapsed`.
5. Default accent is purple. A saved theme or accent always wins.
6. Delete the replaced files, then run tests and a production build.
