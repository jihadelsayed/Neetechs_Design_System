// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Transient message. kind: "info" | "success" | "danger". The kind is also written as a prefix glyph,
// so meaning never depends on colour. Call show(text, kind); it hides itself (never when reduced-motion
// users need longer: duration is a property). Announced to assistive technology as an alert.
Rectangle {
    id: root
    property int duration: 4000
    property string kind: "info"
    property alias text: label.text
    function show(message, k) { text = message; kind = k || "info"; opacity = 1; timer.restart() }
    function hide() { timer.stop(); opacity = 0 }
    visible: opacity > 0
    opacity: 0
    implicitWidth: Math.min(row.implicitWidth + 2 * NeetechsTokens.spaceLg, 420)
    implicitHeight: row.implicitHeight + 2 * NeetechsTokens.spaceMd
    radius: NeetechsTokens.radiusBase
    color: NeetechsTokens.colorRaised
    border.width: 1
    border.color: kind === "danger" ? NeetechsTokens.colorDanger : kind === "success" ? NeetechsTokens.colorSuccess : NeetechsTokens.colorLineStrong
    Behavior on opacity { NumberAnimation { duration: NeetechsTokens.motionLauncher; easing.type: Easing.OutCubic } }
    Timer { id: timer; interval: root.duration; onTriggered: root.hide() }
    Row {
        id: row
        anchors.centerIn: parent
        spacing: NeetechsTokens.spaceSm
        Text {
            textFormat: Text.PlainText
            text: root.kind === "danger" ? "\u26A0" : root.kind === "success" ? "\u2713" : "\u2139"
            color: root.kind === "danger" ? NeetechsTokens.colorDanger : root.kind === "success" ? NeetechsTokens.colorSuccess : NeetechsTokens.colorAccentText
            font.pixelSize: NeetechsTokens.fontBody
        }
        Text {
            id: label
            textFormat: Text.PlainText
            width: Math.min(implicitWidth, 420 - 4 * NeetechsTokens.spaceLg)
            wrapMode: Text.Wrap
            color: NeetechsTokens.colorText
            font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody
        }
    }
    Accessible.role: Accessible.AlertMessage
    Accessible.name: label.text
}
