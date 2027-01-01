// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// A search button that opens into a field. Escape clears the text first, then collapses and returns
// focus to the button. Focus leaving an empty field collapses it. The field stays out of the focus
// order while collapsed.
Item {
    id: root
    property bool expanded: false
    property string placeholder: qsTr("Search")
    property alias text: field.text
    property int fieldWidth: Math.round(240 * NeetechsTokens.textScale)
    signal cleared()

    implicitHeight: NeetechsTokens.hit + 4
    implicitWidth: button.width + (expanded ? NeetechsTokens.spaceSm + fieldWidth : 0)
    Behavior on implicitWidth { NumberAnimation { duration: NeetechsTokens.motionWorkspace; easing.type: Easing.OutCubic } }

    // NSearchField clears its own text on Escape and lets the key through when it is already empty; that second press collapses.
    Keys.onEscapePressed: event => { if (expanded) { collapse(); event.accepted = true } }

    function expand() { expanded = true; field.forceActiveFocus() }
    function collapse() {
        if (!expanded) return
        expanded = false
        button.forceActiveFocus()
    }

    NButton {
        id: button
        objectName: "searchButton"
        iconName: "edit-find-symbolic"
        variant: "subtle"
        anchors.verticalCenter: parent.verticalCenter
        x: root.mirrored ? parent.width - width : 0
        Accessible.name: root.placeholder
        onClicked: root.expanded ? root.collapse() : root.expand()
    }
    property bool mirrored: Qt.application.layoutDirection === Qt.RightToLeft
    NSearchField {
        id: field
        objectName: "searchField"
        placeholder: root.placeholder
        visible: opacity > 0
        enabled: root.expanded
        opacity: root.expanded ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: NeetechsTokens.motionClose } }
        anchors.verticalCenter: parent.verticalCenter
        width: Math.max(0, root.width - button.width - NeetechsTokens.spaceSm)
        x: root.mirrored ? 0 : button.width + NeetechsTokens.spaceSm
        onCleared: root.cleared()
        onActiveFocusChanged: if (!activeFocus && root.expanded && text.length === 0) root.expanded = false
    }
}
