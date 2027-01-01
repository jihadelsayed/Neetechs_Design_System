// SPDX-License-Identifier: MIT
import QtQuick

// Hold to confirm. `confirmed` fires from a timer started on press, after the full hold; releasing,
// moving off the button or losing focus cancels. It never confirms on a tap, Enter or a screen-reader
// press: those emit `alternateRequested`, and the application must show its own explicit confirmation.
// Hold-to-confirm is a convenience only and never replaces authentication or authorization.
NButton {
    id: root
    property int holdDuration: NeetechsTokens.holdDuration   // clamped to 400..5000 ms
    // "idle", "holding", "confirmed" or "cancelled"
    property string holdState: "idle"
    readonly property real holdProgress: fill.progress
    signal confirmed()
    signal holdCancelled()
    signal alternateRequested()

    readonly property int _duration: Math.min(5000, Math.max(400, holdDuration))
    danger: true
    Keys.onReturnPressed: event => { if (!event.isAutoRepeat) alternateRequested(); event.accepted = true }
    Keys.onEnterPressed: event => { if (!event.isAutoRepeat) alternateRequested(); event.accepted = true }
    Accessible.onPressAction: alternateRequested()

    onPressedChanged: {
        if (pressed && holdState !== "holding") _start()
        else if (!pressed) _cancel()
    }
    onActiveFocusChanged: if (!activeFocus) _cancel()
    onVisibleChanged: if (!visible) _cancel()

    function _start() {
        holdState = "holding"
        fill.progress = 0
        grow.restart()
        timer.restart()
    }
    function _cancel() {
        if (holdState !== "holding") return
        timer.stop()
        grow.stop()
        holdState = "cancelled"
        fill.progress = 0          // snap back at once; the cancel is the fast phase
        holdCancelled()
        holdState = "idle"
    }

    Timer {
        id: timer
        interval: root._duration
        onTriggered: {
            if (root.holdState !== "holding") return
            grow.stop()
            fill.progress = 1
            root.holdState = "confirmed"
            root.confirmed()
            settle.start()
        }
    }
    Timer { id: settle; interval: 400; onTriggered: { if (root.holdState === "confirmed") { fill.progress = 0; root.holdState = "idle" } } }

    Item {
        id: fill
        objectName: "holdFill"
        property real progress: 0
        z: 0.5
        anchors.top: parent.top; anchors.bottom: parent.bottom
        anchors.left: root.mirrored ? undefined : parent.left
        anchors.right: root.mirrored ? parent.right : undefined
        width: parent.width * progress
        clip: true
        Rectangle {
            width: root.width; height: root.height
            x: root.mirrored ? fill.width - width : 0
            radius: NeetechsTokens.radiusSmall
            color: NeetechsTokens.colorDanger
            opacity: 0.3
        }
        NumberAnimation on progress { id: grow; running: false; from: 0; to: 1; duration: root._duration; easing.type: Easing.Linear }
    }
}
