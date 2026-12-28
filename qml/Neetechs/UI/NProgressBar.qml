// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Progress bar. indeterminate shows a sliding block; with reduced motion it becomes a static half fill.
ProgressBar {
    id: root
    property color barColor: NeetechsTokens.colorViolet
    implicitHeight: 6
    implicitWidth: 200
    Accessible.role: Accessible.ProgressBar
    Accessible.name: qsTr("Progress")
    background: Rectangle {
        radius: height / 2
        color: NeetechsTokens.colorPressed
    }
    contentItem: Item {
        clip: true
        Rectangle {
            visible: !root.indeterminate
            // visualPosition is a place, not a length: it runs backwards in right-to-left layouts.
            x: root.mirrored ? parent.width - width : 0
            width: root.position * parent.width
            height: parent.height
            radius: height / 2
            color: root.enabled ? root.barColor : NeetechsTokens.colorTextDisabled
        }
        Rectangle {
            id: block
            visible: root.indeterminate
            width: parent.width * 0.35
            height: parent.height
            radius: height / 2
            color: root.barColor
            x: NeetechsTokens.reduceMotion ? (parent.width - width) / 2 : 0
            SequentialAnimation on x {
                running: root.indeterminate && root.visible && !NeetechsTokens.reduceMotion
                loops: Animation.Infinite
                NumberAnimation { from: -block.width; to: block.parent.width; duration: 1200; easing.type: Easing.InOutCubic }
            }
        }
    }
}
