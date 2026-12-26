// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls
import QtTest
import Neetechs.UI

Item {
    id: scene
    width: 400; height: 200
    Item {
        id: bar
        y: 140; width: 400; height: 60
        Button { id: a; hoverEnabled: true; x: 0; y: 8; width: 44; height: 44; NTooltip { id: tipA; text: "A rather long application name"; clearOf: bar } }
        Button { id: b; hoverEnabled: true; x: 180; y: 8; width: 44; height: 44; NTooltip { id: tipB; text: "Network"; clearOf: bar } }
    }
    Button { id: high; hoverEnabled: true; x: 180; y: 0; width: 44; height: 30; NTooltip { id: tipHigh; text: "Top" } }
    NDock {
        id: dock
        x: 230; y: 140; width: 150; height: 48
        NDockButton { id: inDock; x: 50; y: 10; width: 28; height: 28; Accessible.name: "Workspace 2" }
    }
    TestCase {
        name: "tooltip"
        when: windowShown
        function init() {
            mouseMove(scene, 300, 60)
            scene.forceActiveFocus()
            tryCompare(tipA, "visible", false); tryCompare(tipB, "visible", false); tryCompare(tipHigh, "visible", false)
        }
        function sceneRect(tip) { const p = tip.background.mapToItem(scene, 0, 0); return Qt.rect(p.x, p.y, tip.width, tip.height) }
        function test_waitsThenSitsAboveTheWholeBar() {
            mouseMove(b, 22, 22)
            wait(300); verify(!tipB.visible, "500 ms delay")
            tryCompare(tipB, "opened", true)
            const r = sceneRect(tipB)
            verify(r.y + r.height <= bar.y - 10 && r.y + r.height >= bar.y - 12, "gap " + (bar.y - r.y - r.height))
            fuzzyCompare(r.x + r.width / 2, b.x + b.width / 2, 1)
        }
        function test_staysInsideTheWindowAndFlipsBelow() {
            mouseMove(a, 22, 22); tryCompare(tipA, "opened", true)
            verify(sceneRect(tipA).x >= 0)
            mouseMove(high, 22, 15); tryCompare(tipHigh, "opened", true)
            verify(sceneRect(tipHigh).y >= high.height, "no room above")
        }
        function test_clickDismissesUntilThePointerLeaves() {
            mouseMove(b, 22, 22); tryCompare(tipB, "opened", true)
            mouseClick(b)
            tryCompare(tipB, "visible", false)
            wait(700); verify(!tipB.visible)
        }
        function test_leavingDismissesAndOnlyOneShows() {
            mouseMove(a, 22, 22); tryCompare(tipA, "opened", true)
            mouseMove(b, 22, 22); tryCompare(tipA, "visible", false, 100)
            tryCompare(tipB, "opened", true)
            verify(!tipA.visible)
        }
        function test_dockButtonsBringTheirOwnAndClearTheWholeDock() {
            const tip = findChild(inDock, "dockTooltip") || inDock.tooltip
            compare(tip.text, "Workspace 2")
            mouseMove(inDock, 14, 14); tryCompare(tip, "opened", true)
            const r = sceneRect(tip)
            verify(r.y + r.height <= dock.y - 10, "inside the dock: " + r.y)
        }
        function test_keyboardFocusShowsIt() {
            b.forceActiveFocus(Qt.TabFocusReason)
            tryCompare(tipB, "opened", true)
            scene.forceActiveFocus()
            tryCompare(tipB, "visible", false)
        }
    }
}
