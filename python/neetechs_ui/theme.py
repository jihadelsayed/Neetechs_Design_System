# SPDX-License-Identifier: MIT
"""Qt Widgets adapter: builds a QPalette and a QSS string from the shared tokens.

Pure functions where possible; Qt is imported lazily so the QSS builder works without PySide6.
No application, network or authentication imports belong here.
"""
from . import tokens

_ROLE_ALIASES = {"dark": "dark", "light": "light", "high_contrast": "highContrast", "highContrast": "highContrast"}


def _scheme(scheme: str) -> str:
    try:
        return _ROLE_ALIASES[scheme]
    except KeyError:
        raise ValueError(f"unknown scheme {scheme!r}") from None


def css_color(name: str, scheme: str = "dark") -> str:
    """Token colour as a QSS-safe value (rgba() when it has alpha)."""
    argb = tokens.color(name, _scheme(scheme)).lstrip("#")
    a, r, g, b = (int(argb[i:i + 2], 16) for i in (0, 2, 4, 6))
    if a == 255:
        return f"#{argb[2:]}"
    return f"rgba({r}, {g}, {b}, {a / 255:.3f})"


def build_qss(scheme: str = "dark", *, font_scale: float = 1.0) -> str:
    c = lambda n: css_color(n, scheme)  # noqa: E731
    m = tokens.METRICS
    body = round(m["font_body"] * font_scale)
    return f"""
QWidget {{ background: {c('surface')}; color: {c('text')}; font-family: "{tokens.FONT_FAMILY}"; font-size: {body}px; }}
QWidget:disabled {{ color: {c('textDisabled')}; }}
QLabel, QCheckBox, QRadioButton {{ background: transparent; }}
QPushButton {{ background: {c('raised')}; border: 1px solid {c('line')}; border-radius: {m['radius_small']}px;
  min-height: {m['size_control']}px; padding: 0 {m['space_md']}px; }}
QPushButton:hover {{ background: {c('hover')}; }}
QPushButton:pressed {{ background: {c('pressed')}; }}
QPushButton:focus {{ border: 2px solid {c('focus')}; }}
QPushButton[variant="accent"] {{ background: {c('violet')}; color: {c('onViolet')}; border: none; font-weight: 600; }}
QPushButton[variant="accent"]:pressed {{ background: {c('violetPress')}; }}
QPushButton[variant="danger"] {{ color: {c('danger')}; }}
QPushButton:disabled {{ background: transparent; color: {c('textDisabled')}; }}
QLineEdit, QComboBox, QSpinBox {{ background: {c('inset')}; border: 1px solid {c('line')}; border-radius: {m['radius_base']}px;
  min-height: {m['size_control']}px; padding: 0 {m['space_md']}px; selection-background-color: {c('violet')}; selection-color: {c('onViolet')}; }}
QLineEdit:focus, QComboBox:focus, QSpinBox:focus {{ border: 2px solid {c('focus')}; }}
QAbstractItemView {{ background: {c('raised')}; border: 1px solid {c('lineStrong')}; selection-background-color: {c('selected')}; selection-color: {c('text')}; outline: 0; }}
QToolTip {{ background: {c('raised')}; color: {c('text')}; border: 1px solid {c('lineStrong')}; }}
QProgressBar {{ background: {c('pressed')}; border: none; border-radius: 3px; max-height: 6px; text-visible: false; }}
QProgressBar::chunk {{ background: {c('violet')}; border-radius: 3px; }}
QTabBar::tab {{ padding: 0 {m['space_lg']}px; min-height: {m['size_touch']}px; background: transparent; color: {c('textSecond')}; }}
QTabBar::tab:selected {{ color: {c('text')}; border-bottom: 3px solid {c('amber')}; font-weight: 600; }}
QTabBar::tab:focus {{ outline: 2px solid {c('focus')}; }}
""".strip() + "\n"


def build_palette(scheme: str = "dark"):
    from PySide6.QtGui import QColor, QPalette  # lazy: QSS building must not need Qt

    s = _scheme(scheme)
    col = lambda n: QColor(tokens.color(n, s))  # noqa: E731
    p = QPalette()
    R = QPalette.ColorRole
    for role, name in (
        (R.Window, "surface"), (R.Base, "inset"), (R.AlternateBase, "raised"), (R.Button, "raised"),
        (R.WindowText, "text"), (R.Text, "text"), (R.ButtonText, "text"), (R.PlaceholderText, "textMuted"),
        (R.Highlight, "violet"), (R.HighlightedText, "onViolet"), (R.Link, "accentText"),
        (R.ToolTipBase, "raised"), (R.ToolTipText, "text"),
    ):
        p.setColor(role, col(name))
    for role in (R.WindowText, R.Text, R.ButtonText):
        p.setColor(QPalette.ColorGroup.Disabled, role, col("textDisabled"))
    return p


def apply(app, scheme: str = "dark", *, font_scale: float = 1.0) -> None:
    """Install the palette and stylesheet on a QApplication."""
    app.setPalette(build_palette(scheme))
    app.setStyleSheet(build_qss(scheme, font_scale=font_scale))


def css_colors(scheme: str = "dark") -> dict:
    """Every colour token as a QSS-safe string, keyed by token name (for application stylesheets)."""
    s = _scheme(scheme)
    return {name: css_color(name, s) for name in tokens.COLORS}
