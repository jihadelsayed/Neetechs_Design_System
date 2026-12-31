// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls
import "focus.js" as Focus

// Context menu, drawn inside the owning surface unless popupType says otherwise.
Menu {
    id: root
    padding: 4
    // A menu lies outside the item tree of its window, so it does not get the direction from there.
    Component.onCompleted: {
        contentItem.LayoutMirroring.enabled = Qt.binding(() => Qt.application.layoutDirection === Qt.RightToLeft)
        contentItem.LayoutMirroring.childrenInherit = true
        contentItem.parent.Keys.pressed.connect(turn)   // the item that has the keyboard, before Qt's own handling
    }
    property var returnTo: null
    onAboutToShow: returnTo = parent ? Focus.remember(parent.Window, parent.Overlay.overlay) : null
    onClosed: { if (parent) Focus.giveBack(returnTo, parent.Window); returnTo = null; firstLine = -1 }

    // Opens on an item for someone who uses the keyboard, with the first usable line chosen.
    function popupAt(item) {
        popup(item, item.width / 2, item.height / 2)
        let line = 0 // looked for once open: before that no line counts as visible
        while (line < count - 1 && !(itemAt(line).enabled && itemAt(line).visible)) line++
        firstLine = line
        currentIndex = line
    }
    function usable(line) { const entry = itemAt(line); return entry && entry.enabled && entry.visible && entry.text !== undefined }
    // Up from the first line goes to the last one and Down from the last to the first; Home and End as in any list.
    function turn(event) {
        let first = 0, last = count - 1
        while (first < last && !usable(first)) first++
        while (last > first && !usable(last)) last--
        const line = event.key === Qt.Key_Home || event.key === Qt.Key_Down && currentIndex >= last ? first
            : event.key === Qt.Key_End || event.key === Qt.Key_Up && currentIndex <= first ? last : -1
        if (line < 0 || !usable(line)) return
        currentIndex = line
        event.accepted = true
    }
    // In a window of its own (popupType: Popup.Window) Qt first marks a line by a wrong pointer position.
    // Enter would then run a line nobody pointed at.
    property int firstLine: -1
    onOpened: if (popupType === Popup.Window) settle.restart()
    property Timer settle: Timer { interval: 30; onTriggered: if (root.visible) root.currentIndex = root.firstLine }
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody
    // Entries written as MenuItem children keep the stock look, which reads the palette. Without
    // these colours they follow the system scheme and can vanish against this background.
    // Set per group: a colour without a group would overwrite the disabled one.
    palette {
        active.windowText: NeetechsTokens.colorText
        active.text: NeetechsTokens.colorText
        active.buttonText: NeetechsTokens.colorText
        active.light: NeetechsTokens.colorSelected
        active.midlight: NeetechsTokens.colorSelected
        inactive.windowText: NeetechsTokens.colorText
        inactive.text: NeetechsTokens.colorText
        inactive.buttonText: NeetechsTokens.colorText
        inactive.light: NeetechsTokens.colorSelected
        inactive.midlight: NeetechsTokens.colorSelected
        disabled.windowText: NeetechsTokens.colorTextDisabled
        disabled.text: NeetechsTokens.colorTextDisabled
        disabled.buttonText: NeetechsTokens.colorTextDisabled
        disabled.light: NeetechsTokens.colorSelected
        disabled.midlight: NeetechsTokens.colorSelected
    }
    background: Rectangle {
        implicitWidth: 200
        color: NeetechsTokens.colorRaised
        radius: NeetechsTokens.radiusBase
        border.width: 1
        border.color: NeetechsTokens.colorLineStrong
    }
    delegate: MenuItem {
        id: item
        implicitHeight: NeetechsTokens.sizeControl + 2
        font: root.font
        contentItem: Text { textFormat: Text.PlainText;
            text: item.text
            font: item.font
            color: !item.enabled ? NeetechsTokens.colorTextDisabled : NeetechsTokens.colorText
            verticalAlignment: Text.AlignVCenter
            elide: Text.ElideRight
        }
        background: Rectangle {
            radius: NeetechsTokens.radiusSmall
            color: item.highlighted ? NeetechsTokens.colorSelected : "transparent"
            border.width: item.visualFocus ? 2 : 0
            border.color: NeetechsTokens.colorFocus
        }
    }
}
