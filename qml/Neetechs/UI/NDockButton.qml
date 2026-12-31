// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// One control on a dock or bar: hover, press, selected and keyboard-focus states.
// Give it an icon name or a glyph, or replace contentItem.
AbstractButton {
    id: root
    property string iconName: ""
    property string glyph: ""
    property int iconSize: NeetechsTokens.sizeIcon
    property bool selected: false
    property string tip: Accessible.name   // empty for no tooltip
    property bool tipBlocked: false
    readonly property alias tooltip: hint
    property int inset: NeetechsTokens.spaceXs
    implicitWidth: NeetechsTokens.sizeTouch
    implicitHeight: NeetechsTokens.sizeBar
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    activeFocusOnTab: true
    // Enter presses the focused button, as on other desktops; Qt itself takes only Space.
    Keys.onReturnPressed: event => { if (event.isAutoRepeat) return; click() }
    Keys.onEnterPressed: event => { if (event.isAutoRepeat) return; click() }
    Accessible.role: Accessible.Button

    NTooltip { id: hint; text: root.tip; blocked: root.tipBlocked }

    background: Rectangle {
        anchors.fill: parent
        anchors.margins: root.inset
        radius: NeetechsTokens.radiusBase
        color: root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover
            : root.selected ? NeetechsTokens.colorSelected : "transparent"
        border.width: root.visualFocus ? 2 : 0
        border.color: NeetechsTokens.colorFocus
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
    }
    contentItem: Item {
        NIcon {
            anchors.centerIn: parent
            icon: root.iconName
            glyph: root.glyph
            size: root.iconSize
            tint: true
        }
    }
}
