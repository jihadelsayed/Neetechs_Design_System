// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Compact button. variant: "plain" (default), "accent" (violet), "subtle" (no frame until hover).
Button {
    id: root
    property string variant: "plain"
    property string iconName: ""
    property bool danger: false
    property bool leftAlign: false
    // Opt-in press feedback: the button dips slightly while held. Instant and unscaled with reduced motion.
    property bool tapFeedback: false
    scale: tapFeedback && down ? NeetechsTokens.pressScale : 1
    Behavior on scale { NumberAnimation { duration: NeetechsTokens.motionPress; easing.type: Easing.OutCubic } }
    implicitHeight: NeetechsTokens.hit
    implicitWidth: Math.max(NeetechsTokens.hit, contentItem.implicitWidth + leftPadding + rightPadding)
    leftPadding: 12
    rightPadding: 12
    topPadding: 0
    bottomPadding: 0
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    font.weight: variant === "accent" ? Font.DemiBold : Font.Medium
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    activeFocusOnTab: true
    // Enter presses the focused button, as on other desktops; Qt itself takes only Space.
    Keys.onReturnPressed: event => { if (event.isAutoRepeat) return; click() }
    Keys.onEnterPressed: event => { if (event.isAutoRepeat) return; click() }

    readonly property color fg: !enabled ? NeetechsTokens.colorTextDisabled
        : variant === "accent" ? NeetechsTokens.colorOnViolet
        : danger ? NeetechsTokens.colorDanger : NeetechsTokens.colorText

    contentItem: Item {
      id: content
      // What stands beside the text. Its natural width is asked for even while it is shortened, so it can grow back.
      readonly property real beside: root.iconName.length > 0 ? NeetechsTokens.sizeIcon + row.spacing : 0
      implicitWidth: root.text.length > 0 ? Math.ceil(beside + label.implicitWidth) : row.implicitWidth
      implicitHeight: row.implicitHeight
      Row {
        id: row
        spacing: 8
        layoutDirection: root.mirrored ? Qt.RightToLeft : Qt.LeftToRight
        anchors.verticalCenter: parent.verticalCenter
        anchors.left: root.leftAlign ? parent.left : undefined
        anchors.horizontalCenter: root.leftAlign ? undefined : parent.horizontalCenter
        NIcon {
            visible: root.iconName.length > 0
            icon: root.iconName
            tint: true
            tintColor: root.fg
            size: NeetechsTokens.sizeIcon
            anchors.verticalCenter: parent.verticalCenter
        }
        Text { id: label; textFormat: Text.PlainText;
            visible: root.text.length > 0
            readonly property real room: Math.max(0, content.width - content.beside)
            width: room + 1 < implicitWidth ? room : implicitWidth
            text: root.text
            font: root.font
            color: root.fg
            elide: Text.ElideRight
            anchors.verticalCenter: parent.verticalCenter
        }
      }
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: !root.enabled ? "transparent"
            : root.variant === "accent" ? (root.down ? NeetechsTokens.colorVioletPress : root.hovered ? Qt.lighter(NeetechsTokens.colorViolet, 1.1) : NeetechsTokens.colorViolet)
            : root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover
            : root.variant === "subtle" ? "transparent" : NeetechsTokens.colorRaised
        border.width: root.activeFocus && root.visualFocus ? 2 : (root.variant === "plain" ? 1 : 0)
        border.color: root.activeFocus && root.visualFocus ? NeetechsTokens.colorFocus : NeetechsTokens.colorLine
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
    }
    Accessible.name: text.length > 0 ? text : (ToolTip.text || "")
}
