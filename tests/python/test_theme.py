# SPDX-License-Identifier: MIT
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "python"))
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from neetechs_ui import tokens, theme  # noqa: E402


def contrast(fg, bg):
    def lum(h):
        h = h.lstrip("#")[-6:]
        ch = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        ch = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in ch]
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
    a, b = sorted((lum(fg), lum(bg)), reverse=True)
    return (a + 0.05) / (b + 0.05)


class TokenTests(unittest.TestCase):
    def test_duration_scaling(self):
        self.assertEqual(tokens.duration_ms("open"), 220)
        self.assertEqual(tokens.duration_ms("open", "performance"), 132)
        self.assertEqual(tokens.duration_ms("open", "premium", reduce_motion=True), 0)

    def test_size_class(self):
        self.assertEqual([tokens.size_class(w) for w in (360, 700, 1280)], ["compact", "medium", "expanded"])

    def test_text_contrast_meets_aa_in_every_scheme(self):
        for scheme in tokens.SCHEMES:
            for fg, bg in (("text", "surface"), ("textSecond", "surface"), ("textMuted", "surface"), ("onViolet", "violet"), ("warning", "surface"), ("danger", "surface"), ("success", "surface"), ("accentText", "surface")):
                self.assertGreaterEqual(contrast(tokens.color(fg, scheme), tokens.color(bg, scheme)), 4.5, f"{fg}/{bg} {scheme}")

    def test_focus_ring_visible_against_surface(self):
        for scheme in tokens.SCHEMES:
            self.assertGreaterEqual(contrast(tokens.color("focus", scheme), tokens.color("surface", scheme)), 3.0, scheme)


class DesktopPaletteTests(unittest.TestCase):
    def test_roles_complete_and_overrides_documented(self):
        from neetechs_ui import desktop_palette as dp
        for accent in ("orange", "blue"):
            pal = dp.desktop_colors(accent)
            for role in ("app", "surface", "border-strong", "accent", "text-primary", "text-disabled", "on-accent"):
                self.assertRegex(pal[role], r"^#[0-9a-f]{6}$")
        for role in dp.OVERRIDE_REASONS:
            self.assertIn(role, dp.desktop_colors("orange"))

    def test_text_and_accent_contrast(self):
        from neetechs_ui import desktop_palette as dp
        pal = dp.desktop_colors("orange")
        for fg in ("text-primary", "text-secondary", "text-muted", "text-disabled"):
            self.assertGreaterEqual(contrast(pal[fg], pal["surface"]), 3.0 if fg == "text-disabled" else 4.5, fg)
        self.assertGreaterEqual(contrast(pal["on-accent"], pal["accent"]), 4.5)
        self.assertGreaterEqual(contrast(pal["border-strong"], pal["surface"]), 3.0)


class QssTests(unittest.TestCase):
    def test_every_scheme_builds_without_unresolved_tokens(self):
        for scheme in tokens.SCHEMES:
            qss = theme.build_qss(scheme)
            self.assertNotIn("None", qss)
            self.assertIn("QPushButton", qss)
            self.assertEqual(qss.count("{"), qss.count("}"))

    def test_alpha_colours_use_rgba(self):
        self.assertIn("rgba(", theme.css_color("hover", "dark"))
        self.assertTrue(theme.css_color("text", "dark").startswith("#"))

    def test_css_colors_covers_every_token(self):
        self.assertEqual(set(theme.css_colors("light")), set(tokens.COLORS))

    def test_unknown_scheme_rejected(self):
        with self.assertRaises(ValueError):
            theme.build_qss("sepia")


class QtTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            from PySide6.QtWidgets import QApplication
        except ImportError:  # pragma: no cover
            raise unittest.SkipTest("PySide6 not installed")
        cls.app = QApplication.instance() or QApplication([])

    def test_apply_installs_palette_and_stylesheet(self):
        from PySide6.QtGui import QPalette
        from PySide6.QtWidgets import QPushButton
        theme.apply(self.app, "light")
        self.assertEqual(self.app.palette().color(QPalette.ColorRole.Window).name(), tokens.color("surface", "light")[-6:].join(["#", ""]))
        btn = QPushButton("OK"); btn.setProperty("variant", "accent"); btn.ensurePolished(); btn.show()
        self.assertTrue(btn.isVisible())
        self.assertGreaterEqual(btn.sizeHint().height(), tokens.METRICS["size_control"])
        btn.close()


if __name__ == "__main__":
    unittest.main()
