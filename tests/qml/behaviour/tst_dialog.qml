// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls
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
    ListView {
        id: list
        y: 50; width: 200; height: 200
        activeFocusOnTab: true
        model: ListModel { id: rows; ListElement { name: "a" } ListElement { name: "b" } }
        delegate: Text { required property string name; text: name }
    }
    NMenu {
        id: menu
        MenuItem { id: ask; text: "Rename"; onTriggered: dialog.open() }
        MenuItem { text: "Nothing" }
        MenuItem { id: edit; text: "Edit"; onTriggered: field.forceActiveFocus() }
    }
    NTextField { id: field; y: 300 }
    function test_menu_left() {
        list.forceActiveFocus()
        menu.popup(list, 10, 10)
        tryCompare(menu, "opened", true)
        keyClick(Qt.Key_Escape)
        tryCompare(menu, "visible", false)
        tryCompare(list, "activeFocus", true)
    }
    // Menu, then a dialog from it, then back to the list.
    function test_menu_to_dialog() {
        list.forceActiveFocus()
        menu.popup(list, 10, 10)
        tryCompare(menu, "opened", true)
        ask.triggered()
        menu.close()
        tryCompare(dialog, "opened", true)
        tryCompare(menu, "visible", false)
        verify(!list.activeFocus)
        dialog.close()
        tryCompare(dialog, "visible", false)
        tryCompare(list, "activeFocus", true)
    }
    // An entry that puts the keyboard somewhere else is respected.
    function test_menu_to_field() {
        list.forceActiveFocus()
        menu.popup(list, 10, 10)
        tryCompare(menu, "opened", true)
        menu.close()
        edit.triggered()
        tryCompare(menu, "visible", false)
        wait(50)
        verify(field.activeFocus)
    }
    // The row that had the keyboard may be another one afterwards.
    function test_list_that_changed() {
        list.forceActiveFocus()
        list.currentIndex = 1
        dialog.open()
        tryCompare(dialog, "opened", true)
        dialog.close()
        rows.clear()
        rows.append({name: "c"})
        tryCompare(dialog, "visible", false)
        tryCompare(list, "activeFocus", true)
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
