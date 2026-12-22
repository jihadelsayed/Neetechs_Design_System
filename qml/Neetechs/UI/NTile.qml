// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Quick-settings toggle: icon, label, one line of state. `on` is shown by fill
// *and* by the state text, never by colour alone.
AbstractButton {
    id: root
    property string iconName: ""
    property string detail: ""
    property bool on: false
    property bool available: true
    implicitHeight: 56
    implicitWidth: 168
    enabled: available
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    checkable: false
    Accessible.role: Accessible.CheckBox
    Accessible.name: text
    Accessible.description: detail
    Accessible.checked: on

    readonly property color fg: !enabled ? NeetechsTokens.colorTextDisabled : on ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorText
    readonly property color fgSecond: !enabled ? NeetechsTokens.colorTextDisabled : on ? Qt.rgba(1, 1, 1, 0.82) : NeetechsTokens.colorTextMuted

    background: Rectangle {
        radius: NeetechsTokens.radiusBase
        color: root.on && root.enabled ? (root.down ? NeetechsTokens.colorVioletPress : NeetechsTokens.colorViolet)
            : root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : NeetechsTokens.colorRaised
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : (root.on ? "transparent" : NeetechsTokens.colorLine)
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
    }
    contentItem: Row {
        spacing: 10
        leftPadding: 12
        rightPadding: 12
        layoutDirection: root.mirrored ? Qt.RightToLeft : Qt.LeftToRight
        NIcon { icon: root.iconName; tint: true; tintColor: root.fg; size: NeetechsTokens.sizeIconLarge; anchors.verticalCenter: parent.verticalCenter }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            width: root.width - NeetechsTokens.sizeIconLarge - 10 - 24
            Text { textFormat: Text.PlainText;
                width: parent.width
                text: root.text
                color: root.fg
                font.family: NeetechsTokens.fontFamily
                font.pixelSize: NeetechsTokens.fontBody
                font.weight: Font.DemiBold
                elide: Text.ElideRight
            }
            Text { textFormat: Text.PlainText;
                width: parent.width
                text: root.detail
                color: root.fgSecond
                font.family: NeetechsTokens.fontFamily
                font.pixelSize: NeetechsTokens.fontCaption
                elide: Text.ElideRight
            }
        }
    }
}
