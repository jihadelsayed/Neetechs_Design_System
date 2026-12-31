// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// Enter presses the focused control, like Space; holding it down presses once.
TestCase {
    name: "Enter"
    when: windowShown
    width: 300; height: 200
    visible: true
    NButton { id: plain; text: "A"; onClicked: ++count; property int count: 0 }
    NDockButton { id: dock; y: 60; Accessible.name: "B"; onClicked: ++count; property int count: 0 }
    NTile { id: tile; y: 120; text: "C"; onClicked: ++count; property int count: 0 }
    function test_enter_data() { return [{ tag: "button", item: plain }, { tag: "dock button", item: dock }, { tag: "tile", item: tile }] }
    function test_enter(data) {
        data.item.forceActiveFocus()
        keyClick(Qt.Key_Return)
        compare(data.item.count, 1)
        keyClick(Qt.Key_Enter)
        compare(data.item.count, 2)
        keyClick(Qt.Key_Space)
        compare(data.item.count, 3)
        data.item.enabled = false
        keyClick(Qt.Key_Return)
        compare(data.item.count, 3)
    }
}
