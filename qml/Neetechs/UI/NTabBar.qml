// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Tab bar. The active tab has an amber underline and bold text. Use with NTabButton.
TabBar {
    id: root
    implicitHeight: NeetechsTokens.hit
    spacing: 0
    background: Rectangle {
        color: "transparent"
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: NeetechsTokens.colorLine }
    }
}
