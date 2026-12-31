// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Quick-settings toggle: icon, label, one line of state. `on` is shown by fill
// *and* by the state text, never by colour alone. With `opens` set, an arrow at the end leads to
// the details (`opened`), beside the switch itself and reachable with Tab.
AbstractButton {
    id: root
    property string iconName: ""
    property string detail: ""
    property bool on: false
    property bool available: true
    property bool opens: false
    property string opensName: qsTr("%1 settings").arg(text)
    signal opened()
    implicitHeight: Math.round(56 * (1 + NeetechsTokens.textScale) / 2)
    implicitWidth: 168
    enabled: available
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    checkable: false
    // Enter presses the focused button, as on other desktops; Qt itself takes only Space.
    Keys.onReturnPressed: event => { if (event.isAutoRepeat) return; click() }
    Keys.onEnterPressed: event => { if (event.isAutoRepeat) return; click() }
    Accessible.role: Accessible.CheckBox
    Accessible.name: text
    Accessible.description: detail
    Accessible.checked: on

    readonly property color fg: !enabled ? NeetechsTokens.colorTextDisabled : on ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorText
    readonly property color fgSecond: !enabled ? NeetechsTokens.colorTextDisabled : on ? Qt.rgba(1, 1, 1, 0.82) : NeetechsTokens.colorTextMuted

    background: Rectangle {
        radius: NeetechsTokens.radiusBase
        color: root.on && root.enabled ? (root.down ? NeetechsTokens.colorVioletPress : NeetechsTokens.colorViolet)
            : root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : NeetechsTokens.colorRaised
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : (root.on ? "transparent" : NeetechsTokens.colorLine)
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
    }
    contentItem: Row {
        spacing: 10
        leftPadding: 12
        rightPadding: 12
        layoutDirection: root.mirrored ? Qt.RightToLeft : Qt.LeftToRight
        NIcon { icon: root.iconName; tint: true; tintColor: root.fg; size: NeetechsTokens.sizeIconLarge; anchors.verticalCenter: parent.verticalCenter }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            width: root.width - NeetechsTokens.sizeIconLarge - 10 - 24 - (root.opens ? more.width - 8 : 0)
            Text { textFormat: Text.PlainText;
                width: parent.width
                text: root.text
                color: root.fg
                font.family: NeetechsTokens.fontFamily
                font.pixelSize: NeetechsTokens.fontBody
                font.weight: Font.DemiBold
                elide: Text.ElideRight
            }
            Text { textFormat: Text.PlainText;
                width: parent.width
                text: root.detail
                color: root.fgSecond
                font.family: NeetechsTokens.fontFamily
                font.pixelSize: NeetechsTokens.fontCaption
                elide: Text.ElideRight
            }
        }
    }

    AbstractButton {
        id: more
        visible: root.opens
        x: root.mirrored ? 0 : root.width - width
        z: 1
        width: 40
        height: root.height
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        Accessible.name: root.opensName
        onClicked: root.opened()
        background: Item {
            Rectangle {
                anchors.fill: parent
                anchors.margins: 6
                radius: NeetechsTokens.radiusBase
                color: more.down || more.hovered ? (root.on && root.enabled ? Qt.rgba(1, 1, 1, 0.18) : NeetechsTokens.colorHover) : "transparent"
                border.width: more.visualFocus ? 2 : 0
                border.color: root.on && root.enabled ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorFocus
            }
        }
        contentItem: Item {
            NIcon {
                anchors.centerIn: parent
                icon: root.mirrored ? "go-previous-symbolic" : "go-next-symbolic"
                tint: true
                tintColor: root.on && root.enabled ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorTextMuted
                size: NeetechsTokens.sizeIcon
            }
        }
    }
}
