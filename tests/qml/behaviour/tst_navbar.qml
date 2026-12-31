// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import Neetechs.UI

// Inside a rounded panel the bar rounds the corners at the panel's edge, and only those.
Item {
    id: scene
    width: 400; height: 400
    NNavBar { id: nav; width: 200; height: 300; panelRadius: 9; items: [{id: "a", label: "A", icon: ""}, {id: "b", label: "B", icon: ""}] }
    TestCase {
        name: "NavBar"
        when: windowShown
        function corners() { const b = nav.children[0]; return [b.topLeftRadius, b.topRightRadius, b.bottomLeftRadius, b.bottomRightRadius] }
        function test_corners_data() {
            return [{tag: "sidebar", mode: "sidebar", rtl: false, want: [9, 0, 9, 0]}, {tag: "sidebar rtl", mode: "sidebar", rtl: true, want: [0, 9, 0, 9]},
                    {tag: "bottom", mode: "bottom", rtl: false, want: [0, 0, 9, 9]}, {tag: "bottom rtl", mode: "bottom", rtl: true, want: [0, 0, 9, 9]}]
        }
        function test_corners(data) {
            nav.mode = data.mode
            nav.LayoutMirroring.enabled = data.rtl
            compare(corners(), data.want)
        }
    }
}
