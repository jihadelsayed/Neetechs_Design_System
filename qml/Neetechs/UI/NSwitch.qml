// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// On/off switch. State is always shown by position and fill, never by colour alone.
Switch {
    id: root
    implicitHeight: Math.max(NeetechsTokens.hit, contentItem.implicitHeight + 8)
    // Long labels wrap inside the width the parent gives; they never push the layout wider.
    implicitWidth: text.length > 0 ? Math.min(contentItem.implicitWidth, Math.round(360 * NeetechsTokens.textScale)) : indicator.width
    spacing: NeetechsTokens.spaceMd
    padding: 0
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    font.family: NeetechsTokens.fontFamily
    font.pixelSize: NeetechsTokens.fontBody

    // Opt-in: the thumb stretches while pressed and settles when released. No effect with reduced motion.
    property bool squash: false

    indicator: Rectangle {
        implicitWidth: 40
        implicitHeight: 24
        x: root.mirrored ? root.width - width - root.rightPadding : root.leftPadding
        y: (root.height - height) / 2
        radius: height / 2
        color: !root.enabled ? NeetechsTokens.colorLine : root.checked ? NeetechsTokens.colorViolet : NeetechsTokens.colorInset
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : (root.checked ? NeetechsTokens.colorViolet : NeetechsTokens.colorLineStrong)
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
        Rectangle {
            readonly property bool squashed: root.squash && root.down
            width: squashed ? Math.round(18 * NeetechsTokens.squashStretch) : 18
            height: squashed ? Math.round(18 * NeetechsTokens.squashFlatten) : 18
            radius: height / 2
            y: (parent.height - height) / 2
            x: root.checked ? parent.width - width - 3 : 3
            Behavior on width { NumberAnimation { duration: NeetechsTokens.motionPress; easing.type: Easing.OutCubic } }
            Behavior on height { NumberAnimation { duration: NeetechsTokens.motionPress; easing.type: Easing.OutCubic } }
            color: root.checked ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorTextSecond
            Behavior on x { NumberAnimation { duration: NeetechsTokens.motionFeedback; easing.type: Easing.OutCubic } }
        }
    }
    contentItem: Text {
        textFormat: Text.PlainText
        text: root.text
        font: root.font
        color: root.enabled ? NeetechsTokens.colorText : NeetechsTokens.colorTextDisabled
        wrapMode: Text.Wrap
        verticalAlignment: Text.AlignVCenter
        leftPadding: root.mirrored ? 0 : root.indicator.width + root.spacing
        rightPadding: root.mirrored ? root.indicator.width + root.spacing : 0
    }
    Accessible.name: text
    Accessible.role: Accessible.CheckBox
}
