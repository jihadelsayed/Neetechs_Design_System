// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// Larger text has room in every control.
Item {
    id: scene
    width: 600; height: 700
    Column {
        id: controls
        width: 400; spacing: 4
        NButton { text: "Ägypten"; iconName: "go-next" }
        NTextField { text: "Ägypten"; width: 300 }
        NSearchField { text: "Ägypten"; width: 300 }
        NComboBox { model: ["Ägypten"]; width: 300 }
        NCheckBox { text: "Ägypten" }
        NRadioButton { text: "Ägypten" }
        NSwitch { text: "Ägypten" }
        NTile { text: "Ägypten"; detail: "Ägypten"; width: 240 }
        NListRow { text: "Ägypten"; detail: "Ägypten"; width: 300 }
        NMenuItem { text: "Ägypten"; width: 300 }
        NTabButton { text: "Ägypten" }
    }
    TestCase {
        name: "TextScale"
        when: windowShown
        function cleanup() { NeetechsTokens.textScale = 1 }
        // Every text inside an item, with the item that has to hold it.
        function texts(item) {
            let result = []
            for (const child of item.children) { if (child.paintedHeight !== undefined && child.text && child.visible) result.push(child); result = result.concat(texts(child)) }
            return result
        }
        function test_fits_data() { return [{tag: "usual", scale: 1}, {tag: "large", scale: 1.5}] }
        function test_fits(data) {
            NeetechsTokens.textScale = data.scale
            compare(NeetechsTokens.fontBody, Math.round(14 * data.scale))
            waitForRendering(scene)
            for (const control of controls.children) {
                const found = texts(control)
                for (const text of found) {
                    const top = text.mapToItem(control, 0, 0).y
                    verify(top >= -1 && top + text.contentHeight <= control.height + 1, control + " " + text.text + ": " + top + " + " + text.contentHeight + " in " + control.height)
                }
            }
        }
    }
}
