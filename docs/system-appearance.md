# System appearance adapters

These files make upstream desktop applications look like Neetechs without modifying them.
`scripts/generate-system-appearance.py` writes everything in `generated/system/` from
`tokens/neetechs.tokens.json`. Change a token, run the script, commit both. The
`system-appearance` test and the package build fail when the files are stale or when text
would fall below 4.5:1 on any surface.

| Toolkit | File in `neetechs-ui-appearance` | Changes while an app is open |
| --- | --- | --- |
| Qt 6 Widgets, Kirigami, KWin title bars | `color-schemes/Neetechs{Dark,Light,HighContrast}.colors` | Yes |
| KDE defaults (colours, fonts, icons, Breeze style) | `neetechs-ui/xdg/kdeglobals` | New settings apply at next start |
| GTK 3 and GTK 4 | `themes/Neetechs-{Dark,Light,HighContrast}` | Yes |
| Kate and other KDE editors | `org.kde.syntax-highlighting/themes/neetechs-*.theme`, chosen automatically | Yes |
| Konsole | `konsole/Neetechs{,Light,HighContrast}.colorscheme` | New terminal windows |

The GTK themes import the installed upstream Breeze theme (LGPL, a package dependency) and set
colours only; no upstream code is copied here.

## Using them

- Put `/usr/share/neetechs-ui/xdg` in `XDG_CONFIG_DIRS` after the desktop's own directory, and set
  `QT_QPA_PLATFORMTHEME=kde`. Without the platform theme, KDE applications ignore the scheme.
- Switch the KDE scheme with `plasma-apply-colorscheme`, and GTK through the
  `org.gnome.desktop.interface` settings. Neetechs Environment does this from its appearance page.

## Limits

- **libadwaita** applications ignore GTK themes. They follow light/dark and a named accent (purple) only.
- **Qt 5** applications use the same KDE colour schemes, but only when Debian's Qt 5 platform theme and
  Breeze style (`plasma-integration`'s Qt 5 plugin, `kde-style-breeze-qt5`) are installed.
- **Flatpak** applications follow light/dark through the desktop portal. They cannot see these GTK themes.
- **GTK 2** is not covered.
- Applications that draw their own interface (browsers, VLC skins, VS Code, Electron) keep their identity.
- **High contrast** changes colours only. KDE draws its thin card and field outlines at a fixed strength,
  and libadwaita's own high-contrast mode is not switched on.
