# SPDX-License-Identifier: MIT
"""Bind a Qt Widgets application to a shared appearance preference."""

from PySide6.QtCore import QObject, Qt, Slot
from PySide6.QtWidgets import QApplication

from . import theme


class ThemeBinding(QObject):
    """Apply a scheme and follow Qt appearance changes in system mode."""

    def __init__(self, app: QApplication, preference: str = "system"):
        super().__init__(app)
        self._app = app
        self._hints = app.styleHints()
        self.set_preference(preference)
        self._hints.colorSchemeChanged.connect(self._system_changed)

    def set_preference(self, preference: str) -> None:
        if preference == "system":
            self._apply_system(self._hints.colorScheme())
        else:
            theme.apply(self._app, preference)
        self._preference = preference

    @Slot(Qt.ColorScheme)
    def _system_changed(self, scheme: Qt.ColorScheme) -> None:
        if self._preference == "system":
            self._apply_system(scheme)

    def _apply_system(self, scheme: Qt.ColorScheme) -> None:
        theme.apply(self._app, "dark" if scheme == Qt.ColorScheme.Dark else "light")
