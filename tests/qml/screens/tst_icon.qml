// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// Runs on an ordinary screen next to a sharp one (sharp-second.json).
Item {
    id: scene
    width: 200; height: 100
    // Created with the scene, before it has a window.
    Rectangle { id: early; width: 40; height: 40; color: "white"; NIcon { glyph: "wifi"; size: 16; anchors.centerIn: parent } }
    Component { id: another; Rectangle { x: 60; width: 40; height: 40; color: "white"; NIcon { glyph: "wifi"; size: 16; anchors.centerIn: parent } } }
    TestCase {
        name: "IconBesideSharpScreen"
        when: windowShown
        function test_as_sharp_as_one_made_later() {
            compare(Screen.devicePixelRatio, 1)
            compare(Qt.application.screens.length, 2)
            const late = createTemporaryObject(another, scene)
            waitForRendering(scene)
            const a = grabImage(early), b = grabImage(late)
            let ink = 0
            for (let x = 0; x < 40; ++x) for (let y = 0; y < 40; ++y) {
                compare(a.pixel(x, y), b.pixel(x, y), "at " + x + "," + y)
                if (!Qt.colorEqual(b.pixel(x, y), "white")) ++ink
            }
            verify(ink > 10)
        }
    }
}
