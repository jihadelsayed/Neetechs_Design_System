// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// A line of an NMenu. One that does not apply is left out with `visible`, and takes no room then.
MenuItem {
    id: root
    implicitHeight: NeetechsTokens.sizeControl + 2
    height: visible ? implicitHeight : 0
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    contentItem: Text { textFormat: Text.PlainText;
        text: root.text
        font: root.font
        color: !root.enabled ? NeetechsTokens.colorTextDisabled : NeetechsTokens.colorText
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: root.highlighted ? NeetechsTokens.colorSelected : "transparent"
        border.width: root.visualFocus ? 2 : 0
        border.color: NeetechsTokens.colorFocus
    }
}
