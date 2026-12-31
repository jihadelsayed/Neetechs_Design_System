// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls
import QtTest
import Neetechs.UI

// Entries written in place must follow the Neetechs theme, whatever the system palette says.
Item {
    id: scene
    width: 400; height: 300
    NMenu {
        id: menu
        MenuItem { id: plain; text: "Move here" }
        MenuItem { id: off; text: "Not now"; enabled: false }
    }
    NMenu { id: inside; MenuItem { text: "Paste"; enabled: false } MenuItem { text: "New" } MenuItem { text: "Delete" } }
    NMenu { id: apart; popupType: Popup.Window; MenuItem { text: "Paste"; enabled: false } MenuItem { text: "New" } MenuItem { text: "Delete" } }
    TestCase {
        name: "Menu"
        when: windowShown
        // Qt marks a line by a wrong pointer position when a menu gets its own window (seen on Wayland).
        function test_own_window() {
            apart.popup(scene, 20, 20)
            tryCompare(apart, "opened", true)
            apart.currentIndex = 2
            tryCompare(apart, "currentIndex", -1)
            apart.close()
            tryCompare(apart, "visible", false)
        }
        // From the keyboard the first line that can be used is chosen, and stays chosen.
        function test_from_keyboard_data() { return [{tag: "inside", menu: inside}, {tag: "own window", menu: apart}] }
        function test_from_keyboard(data) {
            data.menu.popupAt(scene)
            tryCompare(data.menu, "opened", true)
            compare(data.menu.currentIndex, 1)
            if (data.menu === apart) apart.currentIndex = 2
            tryCompare(data.menu, "currentIndex", 1)
            data.menu.close()
            tryCompare(data.menu, "visible", false)
        }
        function test_entry_colours_data() { return [{tag: "dark", scheme: "dark"}, {tag: "light", scheme: "light"}] }
        function test_entry_colours(data) {
            NeetechsTokens.scheme = data.scheme
            menu.popup(scene, 20, 20)
            tryCompare(menu, "opened", true)
            compare(plain.palette.windowText, NeetechsTokens.colorText)
            compare(plain.palette.light, NeetechsTokens.colorSelected)
            compare(off.palette.windowText, NeetechsTokens.colorTextDisabled)
            menu.close()
            tryCompare(menu, "visible", false)
        }
    }
}
