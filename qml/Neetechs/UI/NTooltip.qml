// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Templates as T
import "tooltip.js" as Registry

// Child of a control: `NTooltip { text: parent.Accessible.name }`. Shows after a short rest on
// hover or keyboard focus, wholly above `clearOf` (below when there is no room), and goes away
// on press or leave. It is drawn inside the window, so the host window needs that room; a layer
// surface must also keep it outside its input region so it never takes a click.
T.ToolTip {
    id: root
    property Item target: parent
    // The nearest ancestor marked `tooltipBoundary` (NDock is), so it never sits inside a bar.
    property Item clearOf: {
        for (let item = target; item; item = item.parent)
            if (item.tooltipBoundary === true) return item
        return target
    }
    property real gap: 11
    property bool preferBelow: false
    property bool blocked: false           // e.g. while a menu of the same control is open
    property bool dismissed: false
    property bool below: preferBelow
    property real slide: 0
    readonly property bool wanted: target !== null && text.length > 0 && !blocked && !dismissed
        && (target.hovered === true || target.visualFocus === true)

    delay: 500
    timeout: -1
    visible: wanted
    margins: 8                             // keeps it inside the window
    padding: 6
    leftPadding: 10
    rightPadding: 10
    implicitWidth: Math.min(320, Math.ceil(contentItem.implicitWidth) + leftPadding + rightPadding)
    implicitHeight: Math.ceil(contentItem.implicitHeight) + topPadding + bottomPadding
    closePolicy: T.Popup.NoAutoClose
    x: target ? Math.round((target.width - width) / 2) : 0

    function place() {
        if (!target || !clearOf) return
        const top = clearOf.mapToItem(target, 0, 0).y
        const bottom = clearOf.mapToItem(target, 0, clearOf.height).y
        const above = top - gap - implicitHeight
        below = preferBelow || target.mapToItem(null, 0, above).y < margins
        y = Math.round(below ? bottom + gap : above)
    }
    onWantedChanged: {
        if (!wanted) return
        if (Registry.current && Registry.current !== root && Registry.current.present) Registry.current.dismissed = true
        Registry.current = root
        place()
    }
    onAboutToShow: place()
    Component.onDestruction: if (Registry.current === root) Registry.current = null

    // A press dismisses it until the pointer and focus have both left.
    readonly property bool pressedNow: target !== null && (target.down === true || target.pressed === true)
    readonly property bool present: target !== null && (target.hovered === true || target.visualFocus === true)
    onPressedNowChanged: if (pressedNow) dismissed = true
    onPresentChanged: if (!present) dismissed = false

    enter: Transition {
        ParallelAnimation {
            NumberAnimation { property: "opacity"; from: 0; to: 1; duration: Math.round(140 * NeetechsTokens.motionScale) }
            NumberAnimation { target: root; property: "slide"; from: root.below ? -4 : 4; to: 0; duration: Math.round(140 * NeetechsTokens.motionScale); easing.type: Easing.OutCubic }
        }
    }

    contentItem: Text {
        textFormat: Text.PlainText
        text: root.text
        color: NeetechsTokens.colorText
        font.family: NeetechsTokens.fontFamily
        font.pixelSize: NeetechsTokens.fontCaption
        wrapMode: Text.Wrap
        horizontalAlignment: Text.AlignHCenter
        transform: Translate { y: root.slide }
    }
    background: Item {
        transform: Translate { y: root.slide }
        Rectangle {   // soft shadow without a shader, cheap on low-end hardware
            anchors.fill: parent; anchors.margins: -1; anchors.topMargin: 1; anchors.bottomMargin: -3
            radius: NeetechsTokens.radiusSmall + 2
            color: "#000000"
            opacity: 0.22
            visible: NeetechsTokens.scheme !== "highContrast"
        }
        Rectangle {
            anchors.fill: parent
            radius: NeetechsTokens.radiusSmall + 1
            color: NeetechsTokens.colorRaised
            border.width: NeetechsTokens.scheme === "highContrast" ? 2 : 1
            border.color: NeetechsTokens.colorLineStrong
        }
    }
}
