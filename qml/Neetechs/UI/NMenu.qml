// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Context menu drawn inside the owning surface (no extra window).
Menu {
    id: root
    padding: 4
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    // Entries written as MenuItem children keep the stock look, which reads the palette. Without
    // these colours they follow the system scheme and can vanish against this background.
    // Set per group: a colour without a group would overwrite the disabled one.
    palette {
        active.windowText: NeetechsTokens.colorText
        active.text: NeetechsTokens.colorText
        active.buttonText: NeetechsTokens.colorText
        active.light: NeetechsTokens.colorSelected
        active.midlight: NeetechsTokens.colorSelected
        inactive.windowText: NeetechsTokens.colorText
        inactive.text: NeetechsTokens.colorText
        inactive.buttonText: NeetechsTokens.colorText
        inactive.light: NeetechsTokens.colorSelected
        inactive.midlight: NeetechsTokens.colorSelected
        disabled.windowText: NeetechsTokens.colorTextDisabled
        disabled.text: NeetechsTokens.colorTextDisabled
        disabled.buttonText: NeetechsTokens.colorTextDisabled
        disabled.light: NeetechsTokens.colorSelected
        disabled.midlight: NeetechsTokens.colorSelected
    }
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
