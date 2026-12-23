// SPDX-License-Identifier: MIT
import QtQuick

// Label above a control, with an optional help or error line below it.
Column {
    id: root
    property string label: ""
    property string help: ""
    property string error: ""
    default property alias control: slot.data
    spacing: NeetechsTokens.spaceXs
    Text {
        width: parent.width
        visible: root.label.length > 0
        textFormat: Text.PlainText
        text: root.label
        wrapMode: Text.Wrap
        font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody; font.weight: Font.Medium
        color: NeetechsTokens.colorText
    }
    Column { id: slot; width: parent.width }
    Text {
        width: parent.width
        visible: text.length > 0
        textFormat: Text.PlainText
        text: root.error.length > 0 ? root.error : root.help
        wrapMode: Text.Wrap
        font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontCaption
        color: root.error.length > 0 ? NeetechsTokens.colorDanger : NeetechsTokens.colorTextMuted
        Accessible.role: root.error.length > 0 ? Accessible.AlertMessage : Accessible.StaticText
        Accessible.name: text
    }
}
