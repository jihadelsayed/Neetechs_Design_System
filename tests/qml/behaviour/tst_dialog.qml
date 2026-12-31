// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// While a dialog is open the keyboard belongs to it, not to what lies behind.
TestCase {
    name: "Dialog"
    when: windowShown
    width: 500; height: 400
    visible: true
    NButton { id: behind; text: "Behind"; onClicked: ++count; property int count: 0 }
    NDialog {
        id: dialog
        title: "Question"
        footer: [ NButton { id: yes; text: "Yes"; onClicked: ++count; property int count: 0 }, NButton { id: no; text: "No" } ]
    }
    NDialog {
        id: second
        footer: NButton { id: other; text: "Other" }
        onOpened: other.forceActiveFocus()
    }
    function test_one_after_another() {
        behind.forceActiveFocus()
        dialog.open()
        tryCompare(dialog, "opened", true)
        dialog.close()
        second.open()
        tryCompare(dialog, "visible", false)
        tryCompare(second, "opened", true)
        verify(other.activeFocus)
        second.close()
        tryCompare(second, "visible", false)
    }
    function test_keyboard() {
        behind.forceActiveFocus()
        dialog.open()
        tryCompare(dialog, "opened", true)
        verify(!behind.activeFocus)
        for (let i = 0; i < 5; ++i) { keyClick(Qt.Key_Tab); verify(yes.activeFocus || no.activeFocus) }
        if (!yes.activeFocus) keyClick(Qt.Key_Tab)
        keyClick(Qt.Key_Return)
        compare(yes.count, 1)
        compare(behind.count, 0)
        keyClick(Qt.Key_Escape)
        tryCompare(dialog, "visible", false)
        tryCompare(behind, "activeFocus", true) // and it goes back afterwards
    }
}
