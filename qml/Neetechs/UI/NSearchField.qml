// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Search field shared by the launcher, Files and Settings.
// Text is plain; clearing is one click or Escape.
TextField {
    id: root
    property string placeholder: qsTr("Search")
    signal cleared()
    implicitHeight: NeetechsTokens.hit + 4
    implicitWidth: 240
    leftPadding: NeetechsTokens.spaceMd * 2 + NeetechsTokens.sizeIcon
    rightPadding: clearButton.visible ? NeetechsTokens.hit : NeetechsTokens.spaceMd
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    color: NeetechsTokens.colorText
    placeholderText: placeholder
    placeholderTextColor: NeetechsTokens.colorTextMuted
    selectionColor: NeetechsTokens.colorViolet
    selectedTextColor: NeetechsTokens.colorOnViolet
    verticalAlignment: TextInput.AlignVCenter
    selectByMouse: true
    // An on-screen keyboard that guesses words hands them over only when they are finished; a search follows every letter.
    inputMethodHints: Qt.ImhNoPredictiveText | Qt.ImhNoAutoUppercase
    background: Rectangle {
        radius: NeetechsTokens.radiusBase
        color: NeetechsTokens.colorInset
        border.width: root.activeFocus ? 2 : 1
        border.color: root.activeFocus ? NeetechsTokens.colorFocus : NeetechsTokens.colorLine
        NIcon {
            icon: "edit-find-symbolic"
            tint: true
            tintColor: NeetechsTokens.colorTextMuted
            anchors.verticalCenter: parent.verticalCenter
            x: root.mirrored ? parent.width - width - NeetechsTokens.spaceMd : NeetechsTokens.spaceMd
        }
    }
    AbstractButton {
        id: clearButton
        visible: root.text.length > 0
        width: NeetechsTokens.hit; height: NeetechsTokens.hit
        anchors.verticalCenter: parent.verticalCenter
        x: root.mirrored ? 0 : parent.width - width
        onClicked: { root.clear(); root.cleared(); root.forceActiveFocus() }
        contentItem: NIcon { icon: "edit-clear-symbolic"; tint: true; tintColor: NeetechsTokens.colorTextSecond; anchors.centerIn: parent }
        Accessible.name: qsTr("Clear search")
        Accessible.role: Accessible.Button
    }
    Keys.onEscapePressed: (event) => { if (text.length > 0) { clear(); cleared(); event.accepted = true } else event.accepted = false }
    Accessible.name: placeholder
    Accessible.role: Accessible.EditableText
}
