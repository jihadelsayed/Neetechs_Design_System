# neetechs-ui

Neetechs design tokens and theme adapters for Python desktop programs, generated from
[Neetechs_Design_System](https://github.com/jihadelsayed/Neetechs_Design_System).

```sh
pip install "neetechs-ui[qt]"
```

```python
from PySide6.QtWidgets import QApplication
from neetechs_ui import theme

app = QApplication([])
theme.apply(app, "dark")  # "dark", "light" or "highContrast"
```

- `neetechs_ui.tokens`: colors (`#AARRGGBB`), spacing, radius, type, motion and size values. No Qt needed.
- `neetechs_ui.theme`: `QPalette` and style sheet for Qt Widgets (needs the `qt` extra, PySide6 6.7+).
- `neetechs_ui.desktop_palette`: the web dark theme values, for programs that keep the web identity.

This is not a QML component library; Qt Quick components are the `Neetechs.UI` module.

## Following the system appearance

The local preview includes a Qt appearance binding. Create one binding per QApplication.
Pass the application's explicit appearance preference to the binding, including when
that preference changes.

```python
from neetechs_ui.theme_binding import ThemeBinding
appearance = ThemeBinding(app, "system")
appearance.set_preference("dark")
appearance.set_preference("system")
```

System mode follows Qt's color scheme and falls back to light when the platform
reports Unknown. Explicit light, dark and high contrast settings take precedence over
system events. The application supplies its appearance preference.

## Qt Widgets preview

The local 0.1.1.dev1 candidate adds optional PySide6 components. Published 0.1.0 only
provides tokens, palette and stylesheet adapters. Do not pin applications to this
preview. Qualify and publish 0.1.1 separately before moving consumers.

```python
from neetechs_ui.widgets import StatusPanel, action_button, fade_in

panel = StatusPanel()
connection = panel.add_status("remote", translate("Connection"), translate("Offline"))
button = action_button(translate("Connect"), connect, variant="accent")
fade_in(panel, reduced_motion=preferences.reduced_motion)
```

Create a QApplication first. Supply translated labels and update the returned label
with setText. Values remain selectable plain text. Use a unique key per row.
Button variants are default, accent and danger. Motion respects the supplied preference.
Run `python -m unittest discover -s tests/python` from the repository root with PySide6.
