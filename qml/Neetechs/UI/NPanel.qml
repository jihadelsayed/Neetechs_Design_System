// SPDX-License-Identifier: MIT
import QtQuick

// The frame of every popup surface: opaque, one border, one radius. Depth comes
// from the border and the surface step, not from shadows or blur.
Rectangle {
    color: NeetechsTokens.colorSurface
    radius: NeetechsTokens.radiusPanel
    border.width: 1
    border.color: NeetechsTokens.colorLineStrong
    LayoutMirroring.enabled: Qt.application.layoutDirection === Qt.RightToLeft
    LayoutMirroring.childrenInherit: true
}
