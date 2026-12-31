// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Checkbox. Checked state is shown by a tick glyph and fill, never by colour alone.
CheckBox {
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
        radius: NeetechsTokens.radiusSmall - 2
        color: !root.enabled ? NeetechsTokens.colorLine : root.checkState !== Qt.Unchecked ? NeetechsTokens.colorViolet : NeetechsTokens.colorInset
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : (root.checkState !== Qt.Unchecked ? NeetechsTokens.colorViolet : NeetechsTokens.colorLineStrong)
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
        Text {
            anchors.centerIn: parent
            visible: root.checkState !== Qt.Unchecked
            textFormat: Text.PlainText
            text: root.checkState === Qt.PartiallyChecked ? "\u2212" : "\u2713"
            color: NeetechsTokens.colorOnViolet
            font.pixelSize: NeetechsTokens.fontBody
            font.bold: true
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
    Accessible.role: Accessible.CheckBox
}
