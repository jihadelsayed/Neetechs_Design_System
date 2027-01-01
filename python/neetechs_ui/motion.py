# SPDX-License-Identifier: MIT
"""Motion constants and Qt-free helpers shared with the web and QML libraries.

The values come from the generated tokens (tokens/neetechs.tokens.json) and a unit test pins them
to src/styles/tokens/motion.css. Importing this module needs no Qt.
"""

from .tokens import DURATIONS_MS, METRICS

HOLD_DURATION_MS = DURATIONS_MS["holdDuration"]
HOLD_MIN_MS = 400
HOLD_MAX_MS = 5000
PRESS_DURATION_MS = DURATIONS_MS["press"]
PRESS_SCALE = METRICS["interaction_pressScale"]
SQUASH_STRETCH = METRICS["interaction_squashStretch"]
SQUASH_FLATTEN = METRICS["interaction_squashFlatten"]

OUTCOMES = ("", "success", "error", "cancelled")


def clamp_hold(duration_ms):
    return min(HOLD_MAX_MS, max(HOLD_MIN_MS, int(duration_ms)))


def press_scale(reduced_motion):
    return 1.0 if reduced_motion else PRESS_SCALE


def press_duration_ms(reduced_motion):
    return 0 if reduced_motion else PRESS_DURATION_MS
