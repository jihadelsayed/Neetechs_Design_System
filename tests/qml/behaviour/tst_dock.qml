// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

Item {
    width: 400; height: 100
    NAutoHide { id: hide; revealDelay: 40; hideDelay: 60 }
    NDock { id: dock; width: 200; height: 48; revealed: hide.revealed
        NDockButton { id: button; glyph: "sun" }
    }
    TestCase {
        name: "dock"
        when: windowShown
        function init() { hide.mode = "always"; hide.obstructed = false; hide.hovered = false; hide.held = false; tryCompare(hide, "revealed", true) }
        function test_alwaysNeverHides() {
            hide.obstructed = true
            wait(120)
            verify(hide.revealed)
        }
        function test_intelligentHidesOnlyWhenObstructed() {
            hide.mode = "intelligent"
            wait(120)
            verify(hide.revealed, "stays on an empty desktop")
            hide.obstructed = true
            verify(hide.revealed, "waits before hiding")
            tryCompare(hide, "revealed", false)
            hide.obstructed = false
            compare(hide.revealed, true)
        }
        function test_autoHidesAndHoverReveals() {
            hide.mode = "auto"
            tryCompare(hide, "revealed", false)
            hide.hovered = true
            verify(!hide.revealed, "a brush does not reveal")
            tryCompare(hide, "revealed", true)
            hide.hovered = false
            wait(20)
            hide.hovered = true
            wait(100)
            verify(hide.revealed, "coming back cancels the hide")
        }
        function test_lightDockIsNearlyOpaque() {
            // No compositor blur sits behind a dock, so light glass over a dark wallpaper turns grey.
            NeetechsTokens.scheme = "light"
            const light = dock.glassAlpha
            NeetechsTokens.scheme = "dark"
            verify(light >= 0.9, "light dock alpha " + light)
            compare(dock.glassAlpha, NeetechsTokens.effectGlassAlpha)
        }
        function test_heldStaysVisible() {
            hide.mode = "auto"
            tryCompare(hide, "revealed", false)
            hide.held = true
            compare(hide.revealed, true)
            wait(120)
            verify(hide.revealed)
        }
        function test_hiddenDockLeavesNothingBehind() {
            hide.mode = "auto"
            tryCompare(dock, "onScreen", false)
            verify(!button.visible)
        }
    }
}
