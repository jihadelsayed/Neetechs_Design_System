// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Modal side panel. side "start" is the leading edge (left, or right in right-to-left layouts).
// Escape and a click on the dimmed area close it; focus stays inside while it is open.
Drawer {
    id: root
    property string title: ""
    property string side: "start"            // start | end
    default property alias body: bodyColumn.data
    readonly property bool rtl: Qt.application.layoutDirection === Qt.RightToLeft
    edge: (side === "start") !== rtl ? Qt.LeftEdge : Qt.RightEdge
    modal: true
    focus: true
    closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
    width: Math.min(320, (parent ? parent.width : 320) - NeetechsTokens.sizeTouchHit)
    height: parent ? parent.height : 0
    // Set per side: the Basic style defines these, so "padding" alone has no effect.
    topPadding: NeetechsTokens.spaceLg
    bottomPadding: NeetechsTokens.spaceLg
    leftPadding: NeetechsTokens.spaceLg
    rightPadding: NeetechsTokens.spaceLg
    enter: Transition { NumberAnimation { property: "position"; to: 1.0; duration: NeetechsTokens.motionOpen; easing.type: Easing.OutCubic } }
    exit: Transition { NumberAnimation { property: "position"; to: 0.0; duration: NeetechsTokens.motionClose; easing.type: Easing.InOutCubic } }
    Overlay.modal: Rectangle { color: Qt.rgba(0, 0, 0, 0.5) }
    background: Rectangle {
        color: NeetechsTokens.colorSurface
        border.width: 1
        border.color: NeetechsTokens.colorLineStrong
    }
    contentItem: Column {
        LayoutMirroring.enabled: root.rtl
        LayoutMirroring.childrenInherit: true
        spacing: NeetechsTokens.spaceMd
        Accessible.role: Accessible.Pane
        Accessible.name: root.title
        Text {
            width: parent.width
            visible: root.title.length > 0
            textFormat: Text.PlainText
            text: root.title
            wrapMode: Text.Wrap
            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontTitle; font.weight: Font.DemiBold
            color: NeetechsTokens.colorText
            Accessible.role: Accessible.Heading
        }
        Column { id: bodyColumn; width: parent.width; spacing: NeetechsTokens.spaceXs }
    }
}
