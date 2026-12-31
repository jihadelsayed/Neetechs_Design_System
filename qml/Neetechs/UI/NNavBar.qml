// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// One navigation for every form factor; the application supplies the destinations.
// Order, icons and labels stay identical across shapes; only the shape adapts:
//   sidebar (expanded): icon and label in a row
//   rail    (medium):   icon over a small label
//   bottom  (compact):  icon over a small label, spread across the width
// The active destination has an amber bar on its leading edge (top edge in the bottom bar).
Item {
    id: root
    property string mode: "sidebar"          // "sidebar" | "rail" | "bottom"
    property int current: 0
    readonly property bool vertical: mode !== "bottom"
    // Destinations are supplied by the application: [{ id, label, icon }].
    property var items: []
    // Inside a rounded panel: the panel's corner radius, so that the bar keeps to its shape.
    property real panelRadius: 0
    signal activated(string id)

    implicitWidth: vertical ? (mode === "sidebar" ? 200 : 80) : 360
    implicitHeight: vertical ? items.length * (mode === "sidebar" ? 44 : 64) + NeetechsTokens.spaceMd : 64

    Rectangle {
        anchors.fill: parent
        color: NeetechsTokens.colorBar
        // The corners at the panel's edge: the leading side, or the bottom for the bottom bar.
        topLeftRadius: root.vertical && !root.LayoutMirroring.enabled ? root.panelRadius : 0
        topRightRadius: root.vertical && root.LayoutMirroring.enabled ? root.panelRadius : 0
        bottomLeftRadius: !root.vertical || !root.LayoutMirroring.enabled ? root.panelRadius : 0
        bottomRightRadius: !root.vertical || root.LayoutMirroring.enabled ? root.panelRadius : 0
    }
    Rectangle {  // hairline toward the content
        color: NeetechsTokens.colorLine
        visible: true
        width: root.vertical ? 1 : root.width
        height: root.vertical ? root.height : 1
        anchors.right: root.vertical ? parent.right : undefined
        anchors.top: root.vertical ? undefined : parent.top
    }

    Grid {
        anchors.fill: parent
        anchors.margins: root.vertical ? NeetechsTokens.spaceSm : 0
        anchors.topMargin: root.vertical ? NeetechsTokens.spaceMd : 0
        flow: root.vertical ? Grid.TopToBottom : Grid.LeftToRight
        // Both generous: the flow decides the direction, so a mode switch never sees a too-small grid.
        rows: root.items.length
        columns: root.items.length
        spacing: root.vertical ? 2 : 0
        Repeater {
            model: root.items
            delegate: AbstractButton {
                id: button
                required property var modelData
                required property int index
                readonly property bool selected: root.current === index
                width: root.vertical ? parent.width : root.width / root.items.length
                height: root.vertical ? (root.mode === "sidebar" ? Math.max(40, NeetechsTokens.hit) : 60) : root.height
                hoverEnabled: true
                focusPolicy: Qt.StrongFocus
                onClicked: { root.current = index; root.activated(modelData.id) }
                Accessible.name: modelData.label
                Accessible.role: Accessible.PageTab
                Accessible.selected: selected
                background: Rectangle {
                    radius: NeetechsTokens.radiusBase
                    color: button.selected ? NeetechsTokens.colorSelected : button.down ? NeetechsTokens.colorPressed : button.hovered ? NeetechsTokens.colorHover : "transparent"
                    border.width: button.visualFocus ? 2 : 0
                    border.color: NeetechsTokens.colorFocus
                    Rectangle {  // amber state bar
                        visible: button.selected
                        color: NeetechsTokens.colorAmber
                        radius: 2
                        width: root.vertical ? 3 : parent.width * 0.4
                        height: root.vertical ? parent.height * 0.5 : 3
                        anchors.verticalCenter: root.vertical ? parent.verticalCenter : undefined
                        anchors.horizontalCenter: root.vertical ? undefined : parent.horizontalCenter
                        anchors.left: root.vertical ? parent.left : undefined
                        anchors.top: root.vertical ? undefined : parent.top
                    }
                }
                contentItem: Item {
                    Row {
                        visible: root.mode === "sidebar"
                        anchors.verticalCenter: parent.verticalCenter
                        x: NeetechsTokens.spaceLg
                        spacing: NeetechsTokens.spaceMd
                        layoutDirection: button.mirrored ? Qt.RightToLeft : Qt.LeftToRight
                        NIcon { icon: button.modelData.icon; tint: true; tintColor: button.selected ? NeetechsTokens.colorAccentText : NeetechsTokens.colorTextSecond }
                        Text {
                            textFormat: Text.PlainText
                            text: button.modelData.label
                            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody
                            font.weight: button.selected ? Font.DemiBold : Font.Normal
                            color: button.selected ? NeetechsTokens.colorText : NeetechsTokens.colorTextSecond
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }
                    Column {
                        visible: root.mode !== "sidebar"
                        anchors.centerIn: parent
                        spacing: 4
                        NIcon { anchors.horizontalCenter: parent.horizontalCenter; icon: button.modelData.icon; tint: true; tintColor: button.selected ? NeetechsTokens.colorAccentText : NeetechsTokens.colorTextSecond }
                        Text {
                            textFormat: Text.PlainText
                            anchors.horizontalCenter: parent.horizontalCenter
                            width: Math.min(implicitWidth, button.width - 8)
                            text: button.modelData.label
                            elide: Text.ElideRight
                            horizontalAlignment: Text.AlignHCenter
                            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontCaption
                            font.weight: button.selected ? Font.DemiBold : Font.Normal
                            color: button.selected ? NeetechsTokens.colorText : NeetechsTokens.colorTextSecond
                        }
                    }
                }
            }
        }
    }
}
