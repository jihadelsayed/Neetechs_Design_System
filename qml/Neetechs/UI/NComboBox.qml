// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Select. The popup is drawn inside the owning window; the current item is always visible in the field.
ComboBox {
    id: root
    implicitHeight: NeetechsTokens.hit
    implicitWidth: 200
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    leftPadding: NeetechsTokens.spaceMd + (mirrored ? 20 : 0)
    rightPadding: NeetechsTokens.spaceMd + (mirrored ? 0 : 20)

    contentItem: Text {
        textFormat: Text.PlainText
        text: root.displayText
        font: root.font
        color: root.enabled ? NeetechsTokens.colorText : NeetechsTokens.colorTextDisabled
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    indicator: Text {
        textFormat: Text.PlainText
        text: "\u25BE"
        color: root.enabled ? NeetechsTokens.colorTextSecond : NeetechsTokens.colorTextDisabled
        font.pixelSize: NeetechsTokens.fontBody
        x: root.mirrored ? NeetechsTokens.spaceMd : root.width - width - NeetechsTokens.spaceMd
        anchors.verticalCenter: parent.verticalCenter
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: !root.enabled ? "transparent" : root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : NeetechsTokens.colorRaised
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : NeetechsTokens.colorLine
    }
    delegate: ItemDelegate {
        id: item
        required property var modelData
        required property int index
        width: root.width
        implicitHeight: NeetechsTokens.sizeControl + 2
        highlighted: root.highlightedIndex === index
        contentItem: Text {
            textFormat: Text.PlainText
            text: item.modelData[root.textRole] !== undefined ? item.modelData[root.textRole] : item.modelData
            font: root.font
            color: NeetechsTokens.colorText
            verticalAlignment: Text.AlignVCenter
            elide: Text.ElideRight
        }
        background: Rectangle {
            radius: NeetechsTokens.radiusSmall
            color: item.highlighted ? NeetechsTokens.colorSelected : "transparent"
        }
    }
    popup: Popup {
        y: root.height + 2
        width: root.width
        padding: 4
        implicitHeight: Math.min(contentItem.implicitHeight + 8, 280)
        contentItem: ListView {
            clip: true
            implicitHeight: contentHeight
            model: root.popup.visible ? root.delegateModel : null
            currentIndex: root.highlightedIndex
        }
        background: Rectangle {
            color: NeetechsTokens.colorRaised
            radius: NeetechsTokens.radiusBase
            border.width: 1
            border.color: NeetechsTokens.colorLineStrong
        }
    }
    Accessible.name: displayText
}
