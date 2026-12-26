// SPDX-License-Identifier: MIT
import QtQuick

// Decides whether an edge surface (dock, taskbar) is shown. Pure logic: the host
// reports facts, this item answers `revealed`. It draws nothing.
//   mode       "always" | "intelligent" (hide while something needs the space) | "auto" (hide when unused)
//   obstructed a window covers the surface's area, or is maximized or fullscreen
//   hovered    the pointer is on the surface or on its reveal edge
//   held       interaction that must not be interrupted: an open menu, keyboard focus, a drag
Item {
    id: root
    property string mode: "always"
    property bool obstructed: false
    property bool hovered: false
    property bool held: false
    property int revealDelay: 80   // ignores a pointer that only brushes the edge
    property int hideDelay: 400    // forgives leaving the surface for a moment
    readonly property bool wanted: mode === "always" || held || hovered || (mode === "intelligent" && !obstructed)
    property bool revealed: true
    visible: false

    // Show without waiting for anything but the hover delay; hide after hideDelay.
    function update() {
        if (wanted === revealed) { timer.stop(); return }
        const delay = !wanted ? hideDelay : (hovered && !held && mode !== "always" ? revealDelay : 0)
        if (delay <= 0) { timer.stop(); revealed = wanted; return }
        timer.interval = delay
        timer.restart()
    }
    Timer { id: timer; onTriggered: root.revealed = root.wanted }
    onWantedChanged: update()
    Component.onCompleted: { timer.stop(); revealed = wanted }
}
