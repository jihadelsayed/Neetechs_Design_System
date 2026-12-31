// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Selectable list row: title, optional detail, optional leading icon. Selection is shown by fill and an
// amber leading bar. Use as a ListView delegate base or standalone.
ItemDelegate {
    id: root
    property string detail: ""
    property string iconName: ""
    property bool selected: false
    implicitHeight: Math.max(NeetechsTokens.hit, detail.length > 0 ? Math.round(52 * (1 + NeetechsTokens.textScale) / 2) : NeetechsTokens.hit)
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    leftPadding: NeetechsTokens.spaceMd
    rightPadding: NeetechsTokens.spaceMd
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    contentItem: Row {
        spacing: NeetechsTokens.spaceMd
        layoutDirection: root.mirrored ? Qt.RightToLeft : Qt.LeftToRight
        NIcon { visible: root.iconName.length > 0; icon: root.iconName; tint: true; tintColor: NeetechsTokens.colorTextSecond; anchors.verticalCenter: parent.verticalCenter }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            width: root.availableWidth - (root.iconName.length > 0 ? NeetechsTokens.sizeIcon + NeetechsTokens.spaceMd : 0)
            Text { width: parent.width; textFormat: Text.PlainText; text: root.text; font.family: root.font.family; font.pixelSize: root.font.pixelSize; elide: Text.ElideRight
                color: root.enabled ? NeetechsTokens.colorText : NeetechsTokens.colorTextDisabled; font.weight: root.selected ? Font.DemiBold : Font.Normal }
            Text { width: parent.width; visible: root.detail.length > 0; textFormat: Text.PlainText; text: root.detail; elide: Text.ElideRight
                font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontCaption; color: NeetechsTokens.colorTextMuted }
        }
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: root.selected ? NeetechsTokens.colorSelected : root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : "transparent"
        border.width: root.visualFocus ? 2 : 0
        border.color: NeetechsTokens.colorFocus
        Rectangle { visible: root.selected; width: 3; height: parent.height * 0.5; radius: 2; color: NeetechsTokens.colorAmber
            anchors.verticalCenter: parent.verticalCenter; x: root.mirrored ? parent.width - width : 0 }
    }
    Accessible.name: text
    Accessible.description: detail
    Accessible.selected: selected
}
