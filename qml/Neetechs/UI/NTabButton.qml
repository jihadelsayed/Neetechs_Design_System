// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

TabButton {
    id: root
    implicitHeight: NeetechsTokens.hit
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    font.weight: checked ? Font.DemiBold : Font.Normal
    contentItem: Text {
        textFormat: Text.PlainText
        text: root.text
        font: root.font
        color: !root.enabled ? NeetechsTokens.colorTextDisabled : root.checked ? NeetechsTokens.colorText : NeetechsTokens.colorTextSecond
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : "transparent"
        border.width: root.visualFocus ? 2 : 0
        border.color: NeetechsTokens.colorFocus
        Rectangle {
            visible: root.checked
            anchors.bottom: parent.bottom
            width: parent.width; height: 3; radius: 2
            color: NeetechsTokens.colorAmber
        }
    }
    Accessible.name: text
}
