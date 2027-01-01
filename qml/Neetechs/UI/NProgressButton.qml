// SPDX-License-Identifier: MIT
import QtQuick

// A button for work that takes a while. Handle `activated`, not `clicked`: while busy it
// refuses every input path without being disabled, so focus, name and size stay put.
// progress is 0..1, or negative when the amount is unknown. Set busy from the real operation.
// outcome is "", "success", "error" or "cancelled": set it only from the operation's real result
// (never from a timer) and clear it when the next action starts.
NButton {
    id: root
    property bool busy: false
    property real progress: -1
    property string outcome: ""
    signal activated()
    onClicked: if (!busy) activated()
    onBusyChanged: if (busy) outcome = ""
    Accessible.description: busy ? qsTr("Working")
        : outcome === "success" ? qsTr("Done")
        : outcome === "error" ? qsTr("Failed")
        : outcome === "cancelled" ? qsTr("Cancelled") : ""

    NProgressBar {
        objectName: "progressBar"
        visible: root.busy || root.outcome !== ""
        anchors.left: parent.left; anchors.right: parent.right; anchors.bottom: parent.bottom
        anchors.leftMargin: NeetechsTokens.radiusSmall; anchors.rightMargin: NeetechsTokens.radiusSmall
        anchors.bottomMargin: 3
        height: 3
        indeterminate: root.busy && root.progress < 0
        value: root.outcome !== "" ? 1 : Math.max(0, root.progress)
        barColor: root.outcome === "success" ? NeetechsTokens.colorSuccess
            : root.outcome === "error" ? NeetechsTokens.colorDanger
            : root.outcome === "cancelled" ? NeetechsTokens.colorWarning
            : root.variant === "accent" ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorViolet
    }
}
