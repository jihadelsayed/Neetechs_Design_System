// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// The arrow of a tile opens the details and never flips the switch; the rest of the tile only flips it.
Item {
    id: scene
    width: 400; height: 120
    TestCase {
        name: "Tile"
        when: windowShown

        Component { id: tile; NTile { width: 180; text: "Wi-Fi"; detail: "Home"; opens: true } }
        SignalSpy { id: clicks; signalName: "clicked" }
        SignalSpy { id: opens; signalName: "opened" }

        function make(properties) {
            const item = createTemporaryObject(tile, scene, properties || {})
            clicks.target = item; opens.target = item
            clicks.clear(); opens.clear()
            waitForRendering(item)
            return item
        }
        function test_parts() {
            const item = make()
            mouseClick(item, item.width - 12, item.height / 2)
            compare(opens.count, 1); compare(clicks.count, 0)
            mouseClick(item, 30, item.height / 2)
            compare(opens.count, 1); compare(clicks.count, 1)
        }
        function test_mirrored() {
            const item = make()
            item.LayoutMirroring.enabled = true
            mouseClick(item, 12, item.height / 2)
            compare(opens.count, 1); compare(clicks.count, 0)
        }
        function test_without_arrow() {
            const item = make({ opens: false })
            mouseClick(item, item.width - 12, item.height / 2)
            compare(opens.count, 0); compare(clicks.count, 1)
        }
    }
}
