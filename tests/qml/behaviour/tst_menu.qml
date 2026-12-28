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
    TestCase {
        name: "Menu"
        when: windowShown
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
