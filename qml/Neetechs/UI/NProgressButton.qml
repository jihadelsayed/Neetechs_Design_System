// SPDX-License-Identifier: MIT
import QtQuick

// A button for work that takes a while. Handle `activated`, not `clicked`: while busy it
// refuses every input path without being disabled, so focus, name and size stay put.
// progress is 0..1, or negative when the amount is unknown. Set busy from the real operation.
NButton {
    id: root
    property bool busy: false
    property real progress: -1
    signal activated()
    onClicked: if (!busy) activated()
    Accessible.description: busy ? qsTr("Working") : ""

    NProgressBar {
        objectName: "progressBar"
        visible: root.busy
        anchors.left: parent.left; anchors.right: parent.right; anchors.bottom: parent.bottom
        anchors.leftMargin: NeetechsTokens.radiusSmall; anchors.rightMargin: NeetechsTokens.radiusSmall
        anchors.bottomMargin: 3
        height: 3
        indeterminate: root.progress < 0
        value: Math.max(0, root.progress)
        barColor: root.variant === "accent" ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorViolet
    }
}
