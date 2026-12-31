// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Modal dialog drawn inside the owning window. Escape closes it; focus is trapped by Popup.
// Provide buttons as children of the footer row via `actions` or use the default content area.
Popup {
    id: root
    property string title: ""
    property string message: ""
    default property alias body: bodyColumn.data
    property alias footer: footerRow.data
    modal: true
    focus: true
    closePolicy: Popup.CloseOnEscape
    // The keyboard goes back to where it was, unless another popup has it by then.
    property Item returnTo: null
    onAboutToShow: returnTo = parent ? parent.Window.activeFocusItem : null
    onClosed: {
        let now = parent ? parent.Window.activeFocusItem : null
        while (now && now !== parent.Overlay.overlay) now = now.parent
        if (!now && returnTo && returnTo.visible) returnTo.forceActiveFocus(Qt.PopupFocusReason)
        returnTo = null
    }
    anchors.centerIn: Overlay.overlay
    width: Math.min(420, (parent ? parent.width : 420) - 2 * NeetechsTokens.spaceLg)
    padding: NeetechsTokens.spaceXl
    enter: Transition { NumberAnimation { property: "opacity"; from: 0; to: 1; duration: NeetechsTokens.motionLauncher; easing.type: Easing.OutCubic } }
    exit: Transition { NumberAnimation { property: "opacity"; from: 1; to: 0; duration: NeetechsTokens.motionClose; easing.type: Easing.InOutCubic } }
    Overlay.modal: Rectangle { color: Qt.rgba(0, 0, 0, 0.5) }
    background: Rectangle {
        color: NeetechsTokens.colorSurface
        radius: NeetechsTokens.radiusPanel
        border.width: 1
        border.color: NeetechsTokens.colorLineStrong
    }
    contentItem: Column {
        // Popups live outside the window's item tree, so they do not inherit its mirroring.
        LayoutMirroring.enabled: Qt.application.layoutDirection === Qt.RightToLeft
        LayoutMirroring.childrenInherit: true
        Accessible.role: Accessible.Dialog
        Accessible.name: root.title
        spacing: NeetechsTokens.spaceLg
        Text {
            width: parent.width
            visible: root.title.length > 0
            textFormat: Text.PlainText
            text: root.title
            wrapMode: Text.Wrap
            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontTitle; font.weight: Font.DemiBold
            color: NeetechsTokens.colorText
            Accessible.role: Accessible.Heading
        }
        Text {
            width: parent.width
            visible: root.message.length > 0
            textFormat: Text.PlainText
            text: root.message
            wrapMode: Text.Wrap
            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody
            color: NeetechsTokens.colorTextSecond
        }
        Column { id: bodyColumn; width: parent.width; spacing: NeetechsTokens.spaceSm }
        Flow {
            id: footerRow
            width: parent.width
            spacing: NeetechsTokens.spaceSm
            layoutDirection: Qt.RightToLeft   // the main action at the end of the line; mirrored above
        }
    }
}
