import QtQuick
import QtTest
import Neetechs.UI

Item {
    width: 300; height: 100
    NHoldButton { id: hold; width: 160; text: "Delete"; holdDuration: 500 }
    SignalSpy { id: confirmed; target: hold; signalName: "confirmed" }
    SignalSpy { id: cancelled; target: hold; signalName: "holdCancelled" }
    SignalSpy { id: alternate; target: hold; signalName: "alternateRequested" }
    TestCase {
        name: "holdButton"
        when: windowShown
        function init() { NeetechsTokens.reduceMotion = false; hold.forceActiveFocus(); confirmed.clear(); cancelled.clear(); alternate.clear(); wait(450) }
        function test_releaseEarlyCancels() {
            mousePress(hold)
            wait(150)
            compare(hold.holdState, "holding")
            verify(hold.holdProgress > 0 && hold.holdProgress < 1)
            mouseRelease(hold)
            wait(600)
            compare(confirmed.count, 0)
            compare(cancelled.count, 1)
            compare(hold.holdState, "idle")
            compare(hold.holdProgress, 0)
        }
        function test_movingOffCancels() {
            mousePress(hold)
            wait(100)
            mouseMove(hold, 400, 60)
            wait(600)
            compare(confirmed.count, 0)
            mouseRelease(hold, 400, 60)
        }
        function test_fullHoldConfirmsOnce() {
            mousePress(hold)
            wait(700)
            mouseRelease(hold)
            compare(confirmed.count, 1)
            compare(alternate.count, 0)
        }
        function test_tapAndEnterNeverConfirm() {
            mouseClick(hold)
            keyClick(Qt.Key_Return)
            wait(700)
            compare(confirmed.count, 0)
            compare(alternate.count, 1)
        }
        function test_keyboardHoldConfirms() {
            keyPress(Qt.Key_Space)
            wait(700)
            keyRelease(Qt.Key_Space)
            compare(confirmed.count, 1)
        }
        function test_reducedMotionKeepsTheClock() {
            NeetechsTokens.reduceMotion = true
            mousePress(hold)
            wait(200)
            verify(hold.holdProgress > 0 && hold.holdProgress < 1)
            wait(500)
            mouseRelease(hold)
            compare(confirmed.count, 1)
        }
        function test_durationIsClamped() {
            hold.holdDuration = 10
            compare(hold._duration, 400)
            hold.holdDuration = 500
        }
    }
}
