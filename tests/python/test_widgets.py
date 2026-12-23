import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "python"))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from PySide6.QtCore import Qt
from PySide6.QtWidgets import QApplication
from neetechs_ui.widgets import StatusPanel, action_button, fade_in


class Widgets(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])

    def test_status_plain_and_accessible(self):
        panel = StatusPanel()
        panel.setLayoutDirection(Qt.RightToLeft)
        field = panel.add_status("device", "Computer", "<b>literal</b>")
        self.assertEqual(field.textFormat(), Qt.PlainText)
        self.assertEqual(field.accessibleName(), "Computer")
        self.assertRaises(ValueError, panel.add_status, "device", "Computer")

    def test_action_and_motion(self):
        clicks = []
        button = action_button("Go", lambda: clicks.append(True), variant="accent")
        button.click()
        self.assertEqual(clicks, [True])
        self.assertEqual(button.property("variant"), "accent")
        fade_in(button, reduced_motion=False)
        self.assertIsNotNone(button.graphicsEffect())
        fade_in(button, reduced_motion=True)
        self.assertIsNone(button.graphicsEffect())
