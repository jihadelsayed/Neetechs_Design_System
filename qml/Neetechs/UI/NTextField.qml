// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Single-line text input. Set invalid to show the error frame; say what is wrong with NFormField.
TextField {
    id: root
    property bool invalid: false
    implicitHeight: NeetechsTokens.hit + 4
    implicitWidth: 240
    leftPadding: NeetechsTokens.spaceMd
    rightPadding: NeetechsTokens.spaceMd
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    color: enabled ? NeetechsTokens.colorText : NeetechsTokens.colorTextDisabled
    placeholderTextColor: NeetechsTokens.colorTextMuted
    selectionColor: NeetechsTokens.colorViolet
    selectedTextColor: NeetechsTokens.colorOnViolet
    verticalAlignment: TextInput.AlignVCenter
    selectByMouse: true
    background: Rectangle {
        radius: NeetechsTokens.radiusBase
        color: NeetechsTokens.colorInset
        border.width: root.activeFocus || root.invalid ? 2 : 1
        border.color: root.invalid ? NeetechsTokens.colorDanger : root.activeFocus ? NeetechsTokens.colorFocus : NeetechsTokens.colorLine
    }
    Accessible.role: Accessible.EditableText
    Accessible.name: placeholderText
}
