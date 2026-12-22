// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Radio button. The selected option shows an inner dot, not only a colour change.
RadioButton {
    id: root
    implicitHeight: Math.max(NeetechsTokens.hit, contentItem.implicitHeight + 8)
    spacing: NeetechsTokens.spaceMd
    padding: 0
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody

    indicator: Rectangle {
        implicitWidth: 20
        implicitHeight: 20
        x: root.mirrored ? root.width - width - root.rightPadding : root.leftPadding
        y: (root.height - height) / 2
        radius: width / 2
        color: root.enabled ? NeetechsTokens.colorInset : NeetechsTokens.colorLine
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : (root.checked ? NeetechsTokens.colorViolet : NeetechsTokens.colorLineStrong)
        Rectangle {
            anchors.centerIn: parent
            width: 10; height: 10; radius: 5
            visible: root.checked
            color: root.enabled ? NeetechsTokens.colorViolet : NeetechsTokens.colorTextDisabled
        }
    }
    contentItem: Text {
        textFormat: Text.PlainText
        text: root.text
        font: root.font
        color: root.enabled ? NeetechsTokens.colorText : NeetechsTokens.colorTextDisabled
        wrapMode: Text.Wrap
        verticalAlignment: Text.AlignVCenter
        leftPadding: root.mirrored ? 0 : root.indicator.width + root.spacing
        rightPadding: root.mirrored ? root.indicator.width + root.spacing : 0
    }
    Accessible.name: text
    Accessible.role: Accessible.RadioButton
}
