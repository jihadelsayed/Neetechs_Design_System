// SPDX-License-Identifier: MIT
import QtQuick

// A dock or taskbar surface that slides out through the bottom edge and back.
// `floating` draws rounded corners and leaves the gap to the host; a docked bar is square.
// Only position and opacity animate, and both are skipped with reduced motion.
Item {
    id: root
    readonly property bool tooltipBoundary: true
    property bool revealed: true
    property bool floating: true
    property real hiddenOffset: height   // how far down it travels to leave the screen
    property color color: NeetechsTokens.colorBar
    // Nothing blurs behind a dock: thin light glass over a dark wallpaper reads as grey.
    property real glassAlpha: NeetechsTokens.scheme === "light" ? 0.94 : NeetechsTokens.effectGlassAlpha
    default property alias content: holder.data
    // False once fully hidden, so hidden controls are neither drawn nor focusable.
    readonly property bool onScreen: revealed || slide.y < hiddenOffset

    Item {
        id: body
        width: parent.width
        height: parent.height
        visible: root.onScreen
        enabled: root.revealed
        opacity: root.revealed ? 1 : 0
        transform: Translate {
            id: slide
            y: root.revealed ? 0 : root.hiddenOffset
            Behavior on y { NumberAnimation { duration: root.revealed ? NeetechsTokens.motionLauncher : NeetechsTokens.motionClose; easing.type: root.revealed ? Easing.OutCubic : Easing.InCubic } }
        }
        Behavior on opacity { NumberAnimation { duration: NeetechsTokens.motionClose } }
        NGlassSurface {
            anchors.fill: parent
            color: root.color
            alpha: root.glassAlpha
            radius: root.floating ? NeetechsTokens.radiusPanel + NeetechsTokens.spaceXs : 0
        }
        Item {
            id: holder
            anchors.fill: parent
        }
    }
}
