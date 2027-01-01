# SPDX-License-Identifier: MIT
"""Motion constants and Qt-free helpers shared with the web and QML libraries.

The values mirror src/styles/tokens/motion.css and qml/Neetechs/UI/NeetechsTokens.qml; a unit
test fails if they drift. Importing this module needs no Qt.
"""

HOLD_DURATION_MS = 1200
HOLD_MIN_MS = 400
HOLD_MAX_MS = 5000
PRESS_DURATION_MS = 120
PRESS_SCALE = 0.97
SQUASH_STRETCH = 1.25
SQUASH_FLATTEN = 0.85

OUTCOMES = ("", "success", "error", "cancelled")


def clamp_hold(duration_ms):
    return min(HOLD_MAX_MS, max(HOLD_MIN_MS, int(duration_ms)))


def press_scale(reduced_motion):
    return 1.0 if reduced_motion else PRESS_SCALE


def press_duration_ms(reduced_motion):
    return 0 if reduced_motion else PRESS_DURATION_MS
