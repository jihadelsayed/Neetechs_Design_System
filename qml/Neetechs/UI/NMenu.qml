// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Context menu drawn inside the owning surface (no extra window).
Menu {
    id: root
    padding: 4
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    background: Rectangle {
        implicitWidth: 200
        color: NeetechsTokens.colorRaised
        radius: NeetechsTokens.radiusBase
        border.width: 1
        border.color: NeetechsTokens.colorLineStrong
    }
    delegate: MenuItem {
        id: item
        implicitHeight: NeetechsTokens.sizeControl + 2
        font: root.font
        contentItem: Text { textFormat: Text.PlainText;
            text: item.text
            font: item.font
            color: !item.enabled ? NeetechsTokens.colorTextDisabled : NeetechsTokens.colorText
            verticalAlignment: Text.AlignVCenter
            elide: Text.ElideRight
        }
        background: Rectangle {
            radius: NeetechsTokens.radiusSmall
            color: item.highlighted ? NeetechsTokens.colorSelected : "transparent"
            border.width: item.visualFocus ? 2 : 0
            border.color: NeetechsTokens.colorFocus
        }
    }
}
