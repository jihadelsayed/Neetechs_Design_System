import QtQuick
import QtTest
import Neetechs.UI

Item {
    width: 400; height: 200
    NSwitch { id: bare }
    NSwitch { id: labelled; y: 60; text: "Wi-Fi" }

    TestCase {
        name: "Switch"
        when: windowShown
        // A wider item leaves a gap where the switch stands at the end of a line.
        function test_no_wider_than_it_looks() {
            compare(bare.implicitWidth, bare.indicator.width)
            compare(labelled.implicitWidth, labelled.contentItem.implicitWidth)
        }
    }
}
