// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// The coloured part starts at the reading edge and is as long as the value, in both directions.
Item {
    id: scene
    width: 400; height: 200
    NSlider { id: slider; width: 200; value: 25 }
    NProgressBar { id: bar; y: 100; width: 200; value: 0.25 }
    TestCase {
        name: "Fill"
        when: windowShown
        function test_fill_data() {
            return [{tag: "slider ltr", control: slider, rtl: false}, {tag: "slider rtl", control: slider, rtl: true},
                    {tag: "bar ltr", control: bar, rtl: false}, {tag: "bar rtl", control: bar, rtl: true}]
        }
        function test_fill(data) {
            data.control.LayoutMirroring.enabled = data.rtl
            const track = data.control === slider ? slider.background : bar.contentItem
            const fill = track.children[0]
            fuzzyCompare(fill.width, track.width * 0.25, 1)
            fuzzyCompare(fill.x, data.rtl ? track.width - fill.width : 0, 1)
        }
    }
}
