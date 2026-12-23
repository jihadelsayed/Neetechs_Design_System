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
