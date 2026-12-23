// SPDX-License-Identifier: MIT
import QtQuick

// Path to the current place. items: [{ id, label }]; the last one is the current page.
// Wraps instead of clipping. Labels are plain text (file names are untrusted).
Flow {
    id: root
    property var items: []
    signal activated(string id)
    readonly property bool rtl: Qt.application.layoutDirection === Qt.RightToLeft
    spacing: NeetechsTokens.spaceXs
    Accessible.role: Accessible.List
    Accessible.name: qsTr("Breadcrumb")
    Repeater {
        model: root.items
        Row {
            required property var modelData
            required property int index
            readonly property bool current: index === root.items.length - 1
            spacing: NeetechsTokens.spaceXs
            NButton {
                variant: "subtle"
                width: Math.min(implicitWidth, root.width - NeetechsTokens.spaceXl)
                text: modelData.label
                enabled: true
                focusPolicy: current ? Qt.NoFocus : Qt.StrongFocus
                activeFocusOnTab: !current
                font.weight: current ? Font.DemiBold : Font.Normal
                onClicked: if (!current) root.activated(modelData.id)
                Accessible.description: current ? qsTr("Current page") : ""
            }
            Text {
                visible: !current
                height: NeetechsTokens.hit
                verticalAlignment: Text.AlignVCenter
                text: root.rtl ? "‹" : "›"
                font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody
                color: NeetechsTokens.colorTextMuted
                Accessible.ignored: true
            }
        }
    }
}
