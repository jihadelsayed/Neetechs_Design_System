// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// Text that does not fit ends with an ellipsis, inside the button.
Item {
    id: scene
    width: 400; height: 100
    NButton { id: button; text: "Network and phones"; iconName: "go-next"; leftAlign: true }
    NButton { id: middle; y: 50; text: "Network and phones" }
    TestCase {
        name: "Button"
        when: windowShown
        function label(item) { return item.contentItem.children[0].children.find(c => c.elide !== undefined) }
        function test_shortened_and_back() {
            for (const item of [button, middle]) {
                const text = label(item), natural = item.implicitWidth
                verify(!text.truncated)
                item.width = natural - 30
                verify(text.truncated)
                verify(text.mapToItem(item, text.width, 0).x <= item.width)
                compare(item.implicitWidth, natural)
                item.width = natural
                verify(!text.truncated)
            }
        }
    }
}
