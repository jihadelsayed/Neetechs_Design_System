import os
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python"))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from PySide6.QtCore import QPoint, Qt
from PySide6.QtTest import QTest
from PySide6.QtWidgets import QApplication, QLabel

from neetechs_ui import motion
from neetechs_ui.widgets import ActionButton, FavoriteButton, HoldToConfirmButton, SearchExpand, SkeletonHandoff


class Parity(unittest.TestCase):
    """The Python constants must match the web tokens and the QML tokens."""

    def test_matches_css_and_qml(self):
        css = (ROOT / "src/styles/tokens/motion.css").read_text(encoding="utf-8")
        qml = (ROOT / "qml/Neetechs/UI/NeetechsTokens.qml").read_text(encoding="utf-8")
        self.assertIn(f"--nt-duration-hold: {motion.HOLD_DURATION_MS}ms", css)
        self.assertIn(f"--nt-duration-press: {motion.PRESS_DURATION_MS}ms", css)
        self.assertIn(f"--nt-press-scale: {motion.PRESS_SCALE}", css)
        self.assertIn(f"--nt-squash-stretch: {motion.SQUASH_STRETCH}", css)
        self.assertIn(f"--nt-squash-flatten: {motion.SQUASH_FLATTEN}", css)
        self.assertIn(f"holdDuration: {motion.HOLD_DURATION_MS}", qml)
        self.assertIn(f"Math.round({motion.PRESS_DURATION_MS} * motionScale)", qml)
        self.assertTrue(re.search(rf"pressScale: reduceMotion \? 1 : {motion.PRESS_SCALE}", qml))
        self.assertTrue(re.search(rf"squashStretch: reduceMotion \? 1 : {motion.SQUASH_STRETCH}", qml))

    def test_reduced_motion_values(self):
        self.assertEqual(motion.press_scale(True), 1.0)
        self.assertEqual(motion.press_duration_ms(True), 0)
        self.assertEqual(motion.clamp_hold(10), 400)
        self.assertEqual(motion.clamp_hold(99999), 5000)


class Controls(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])

    def hold_button(self):
        button = HoldToConfirmButton("Delete", duration_ms=400)
        button.resize(160, 40)
        button.show()
        button.setFocus()
        self.log = []
        button.confirmed.connect(lambda: self.log.append("confirm"))
        button.hold_cancelled.connect(lambda: self.log.append("cancel"))
        button.alternate_requested.connect(lambda: self.log.append("alt"))
        return button

    def test_hold_release_early_cancels(self):
        b = self.hold_button()
        QTest.mousePress(b, Qt.LeftButton, Qt.NoModifier, QPoint(20, 20))
        QTest.qWait(120)
        self.assertEqual(b.hold_state, "holding")
        self.assertTrue(0 < b.progress < 1)
        QTest.mouseRelease(b, Qt.LeftButton, Qt.NoModifier, QPoint(20, 20))
        QTest.qWait(500)
        self.assertEqual(self.log, ["cancel"])
        self.assertEqual(b.progress, 0)

    def test_full_hold_confirms_once(self):
        b = self.hold_button()
        QTest.mousePress(b, Qt.LeftButton, Qt.NoModifier, QPoint(20, 20))
        QTest.qWait(600)
        QTest.mouseRelease(b, Qt.LeftButton, Qt.NoModifier, QPoint(20, 20))
        self.assertEqual(self.log, ["confirm"])

    def test_enter_and_click_never_confirm(self):
        b = self.hold_button()
        QTest.keyClick(b, Qt.Key_Return)
        b.click()
        QTest.qWait(600)
        self.assertNotIn("confirm", self.log)
        self.assertEqual(self.log.count("alt"), 1)

    def test_keyboard_space_hold_confirms_and_early_release_cancels(self):
        b = self.hold_button()
        QTest.keyPress(b, Qt.Key_Space)
        QTest.qWait(100)
        QTest.keyRelease(b, Qt.Key_Space)
        self.assertEqual(self.log, ["cancel"])
        QTest.keyPress(b, Qt.Key_Space)
        QTest.qWait(600)
        QTest.keyRelease(b, Qt.Key_Space)
        self.assertEqual(self.log, ["cancel", "confirm"])

    def test_leaving_the_button_cancels(self):
        b = self.hold_button()
        b.setMouseTracking(True)
        QTest.mousePress(b, Qt.LeftButton, Qt.NoModifier, QPoint(20, 20))
        QTest.mouseMove(b, QPoint(900, 900))
        QTest.qWait(600)
        self.assertEqual(self.log, ["cancel"])

    def test_action_button_outcome_only_from_caller(self):
        b = ActionButton("Save")
        b.resize(160, 40)
        b.show()
        seen = []
        b.activated.connect(lambda: seen.append(1))
        b.click()
        self.assertEqual(seen, [1])
        b.set_busy(True)
        b.click()
        self.assertEqual(seen, [1])                    # refused while busy
        self.assertEqual(b.accessibleDescription(), "Working")
        b.set_busy(False)
        self.assertFalse(b.progress_bar.isVisible())   # finishing alone never claims success
        b.set_outcome("success")
        self.assertTrue(b.progress_bar.isVisible())
        self.assertEqual(b.accessibleDescription(), "Done")
        b.set_busy(True)
        self.assertEqual(b.outcome, "")                # next action clears the old outcome
        with self.assertRaises(ValueError):
            b.set_outcome("fake")

    def test_search_expand_escape_clears_then_collapses(self):
        s = SearchExpand(reduced_motion=True)
        s.show()
        s.expand()
        self.assertTrue(s.expanded)
        s.field.setText("ab")
        QTest.keyClick(s.field, Qt.Key_Escape)
        self.assertEqual(s.field.text(), "")
        self.assertTrue(s.expanded)
        QTest.keyClick(s.field, Qt.Key_Escape)
        self.assertFalse(s.expanded)
        self.assertEqual(s.field.maximumWidth(), 0)

    def test_favorite_pops_only_when_checked_and_not_reduced(self):
        f = FavoriteButton()
        f.show()
        f.setChecked(True)
        QTest.qWait(60)
        self.assertGreater(f.scale, 1.0)
        QTest.qWait(500)
        self.assertAlmostEqual(f.scale, 1.0, places=2)
        r = FavoriteButton(reduced_motion=True)
        r.setChecked(True)
        QTest.qWait(60)
        self.assertEqual(r.scale, 1.0)

    def test_skeleton_handoff_reveals_content_when_loaded(self):
        handoff = SkeletonHandoff(QLabel("..."), QLabel("Loaded"), reduced_motion=True)
        handoff.show()
        self.assertFalse(handoff.content.isEnabled())
        self.assertTrue(handoff.skeleton.isVisible())
        handoff.set_loaded(True)
        self.assertTrue(handoff.content.isEnabled())
        self.assertFalse(handoff.skeleton.isVisible())


if __name__ == "__main__":
    unittest.main()
