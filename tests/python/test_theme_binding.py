# SPDX-License-Identifier: MIT
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "python"))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from PySide6.QtCore import Qt
from PySide6.QtGui import QPalette
from PySide6.QtWidgets import QApplication

from neetechs_ui import theme
from neetechs_ui.theme_binding import ThemeBinding


class ThemeBindingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])

    def assert_scheme(self, scheme):
        role = QPalette.ColorRole.Window
        self.assertEqual(self.app.palette().color(role), theme.build_palette(scheme).color(role))
        self.assertEqual(self.app.styleSheet(), theme.build_qss(scheme))

    def test_system_updates_and_explicit_override(self):
        binding = ThemeBinding(self.app)
        hints = self.app.styleHints()
        try:
            initial = "dark" if hints.colorScheme() == Qt.ColorScheme.Dark else "light"
            self.assert_scheme(initial)
            hints.colorSchemeChanged.emit(Qt.ColorScheme.Dark)
            self.assert_scheme("dark")
            hints.colorSchemeChanged.emit(Qt.ColorScheme.Unknown)
            self.assert_scheme("light")
            binding.set_preference("highContrast")
            hints.colorSchemeChanged.emit(Qt.ColorScheme.Dark)
            self.assert_scheme("highContrast")
            with self.assertRaises(ValueError):
                binding.set_preference("invalid")
            hints.colorSchemeChanged.emit(Qt.ColorScheme.Light)
            self.assert_scheme("highContrast")
            binding.set_preference("system")
            self.assert_scheme(initial)
            hints.colorSchemeChanged.emit(Qt.ColorScheme.Dark)
            self.assert_scheme("dark")
        finally:
            hints.colorSchemeChanged.disconnect(binding._system_changed)
            binding.deleteLater()
            theme.apply(self.app, "light")
