// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

Item {
    width: 300; height: 100
    NProgressButton { id: button; width: 160; text: "Join" }
    SignalSpy { id: spy; target: button; signalName: "activated" }
    TestCase {
        name: "progressButton"
        when: windowShown
        function init() { button.busy = false; button.progress = -1; button.forceActiveFocus(); spy.clear() }
        function test_activatesWhenIdle() {
            mouseClick(button)
            keyClick(Qt.Key_Space)
            compare(spy.count, 2)
        }
        function test_busyRefusesEveryActivationAndKeepsFocusAndSize() {
            const size = Qt.size(button.width, button.implicitHeight)
            button.busy = true
            mouseClick(button)
            keyClick(Qt.Key_Space)
            compare(spy.count, 0)
            verify(button.activeFocus)
            compare(Qt.size(button.width, button.implicitHeight), size)
            compare(button.text, "Join")
            compare(button.Accessible.description, "Working")
        }
        function test_barFollowsState() {
            const bar = findChild(button, "progressBar")
            verify(!bar.visible)
            button.busy = true
            verify(bar.visible && bar.indeterminate)
            button.progress = 0.4
            verify(!bar.indeterminate)
            fuzzyCompare(bar.value, 0.4, 0.001)
        }
    }
}
