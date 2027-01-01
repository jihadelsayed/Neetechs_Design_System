import QtQuick
import QtTest
import Neetechs.UI

Item {
    width: 400; height: 400
    NButton { id: tap; text: "Tap"; tapFeedback: true }
    NSwitch { id: sw; y: 50; text: "Squash"; squash: true }
    NProgressButton { id: pb; y: 100; width: 160; text: "Save" }
    NFavoriteButton { id: fav; y: 150 }
    NSkeletonHandoff {
        id: handoff; y: 200; width: 100; height: 20
        skeleton: Rectangle { anchors.fill: parent; color: "gray" }
        Text { text: "Loaded" }
    }
    NSearchExpand { id: search; y: 250 }
    TestCase {
        name: "motionParity"
        when: windowShown
        function init() { NeetechsTokens.reduceMotion = false }
        function test_tapFeedbackDipsWhilePressedAndRecovers() {
            mousePress(tap); wait(250)
            fuzzyCompare(tap.scale, 0.97, 0.005)
            mouseRelease(tap); wait(250)
            compare(tap.scale, 1)
        }
        function test_reducedMotionRemovesPressAndSquash() {
            NeetechsTokens.reduceMotion = true
            compare(NeetechsTokens.pressScale, 1)
            compare(NeetechsTokens.squashStretch, 1)
            compare(NeetechsTokens.motionPress, 0)
            mousePress(tap); wait(50)
            compare(tap.scale, 1)
            mouseRelease(tap)
        }
        function test_switchThumbStretchesWhilePressed() {
            const thumb = sw.indicator.children[0]
            compare(thumb.width, 18)
            mousePress(sw); wait(250)
            verify(thumb.width > 18 && thumb.height < 18)
            mouseRelease(sw); wait(250)
            compare(thumb.width, 18)
        }
        function test_outcomeComesOnlyFromTheApplication() {
            const bar = findChild(pb, "progressBar")
            verify(!bar.visible)
            pb.busy = true
            compare(pb.outcome, "")
            pb.busy = false
            verify(!bar.visible)          // finishing alone never claims success
            pb.outcome = "success"
            verify(bar.visible)
            compare(pb.Accessible.description, "Done")
            pb.busy = true                 // the next action clears the old outcome
            compare(pb.outcome, "")
            pb.busy = false
        }
        function test_favoritePopsOnlyWhenBecomingChecked() {
            fav.checked = false
            fav.checked = true
            wait(60)
            verify(fav.children[0].children[0].scale > 1)
            wait(500)
            fuzzyCompare(fav.children[0].children[0].scale, 1, 0.01)
            NeetechsTokens.reduceMotion = true
            fav.checked = false
            fav.checked = true
            compare(fav.children[0].children[0].scale, 1)
            fav.checked = false
        }
        function test_handoffKeepsSizeAndHidesSkeletonWhenLoaded() {
            const size = Qt.size(handoff.width, handoff.height)
            const skeleton = findChild(handoff, "skeleton")
            verify(skeleton.visible)
            handoff.loaded = true
            wait(400)
            verify(!skeleton.visible)
            compare(Qt.size(handoff.width, handoff.height), size)
            handoff.loaded = false
        }
        function test_searchExpandEscapeClearsThenCollapses() {
            const field = findChild(search, "searchField")
            verify(!field.visible)
            mouseClick(findChild(search, "searchButton"))
            wait(400)
            verify(search.expanded)
            verify(field.activeFocus)
            keyClick("a"); keyClick("b")
            compare(field.text, "ab")
            keyClick(Qt.Key_Escape)
            compare(field.text, "")
            verify(search.expanded)
            keyClick(Qt.Key_Escape)
            verify(!search.expanded)
            verify(findChild(search, "searchButton").activeFocus)
        }
    }
}
