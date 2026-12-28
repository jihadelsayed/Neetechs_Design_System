// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Thin slider with a violet fill; the handle grows on hover/focus.
Slider {
    id: root
    implicitHeight: NeetechsTokens.sizeTouch
    hoverEnabled: true
    snapMode: Slider.SnapAlways
    stepSize: 1
    from: 0
    to: 100
    background: Rectangle {
        x: root.leftPadding
        y: root.topPadding + root.availableHeight / 2 - height / 2
        width: root.availableWidth
        height: 4
        radius: 2
        color: NeetechsTokens.colorPressed
        Rectangle {
            // visualPosition is a place, not a length: it runs backwards in right-to-left layouts.
            x: root.mirrored ? parent.width - width : 0
            width: root.position * parent.width
            height: parent.height
            radius: 2
            color: root.enabled ? NeetechsTokens.colorViolet : NeetechsTokens.colorTextDisabled
        }
    }
    handle: Rectangle {
        x: root.leftPadding + root.visualPosition * (root.availableWidth - width)
        y: root.topPadding + root.availableHeight / 2 - height / 2
        width: root.pressed || root.hovered || root.visualFocus ? 18 : 14
        height: width
        radius: width / 2
        color: root.enabled ? NeetechsTokens.colorOnViolet : NeetechsTokens.colorTextDisabled
        border.width: root.visualFocus ? 3 : 2
        border.color: root.visualFocus ? NeetechsTokens.colorFocus : NeetechsTokens.colorViolet
        Behavior on width { NumberAnimation { duration: NeetechsTokens.motionFeedback; easing.type: Easing.OutCubic } }
    }
}
