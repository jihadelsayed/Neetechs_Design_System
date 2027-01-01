// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Favourite toggle with a soft heart pop. `checked` must reflect the saved state: set it after the
// favourite is really stored, and reset it if saving fails. The pop plays only on becoming checked
// and not at all with reduced motion.
AbstractButton {
    id: root
    checkable: true
    implicitWidth: NeetechsTokens.hit
    implicitHeight: NeetechsTokens.hit
    hoverEnabled: true
    focusPolicy: Qt.StrongFocus
    Keys.onReturnPressed: event => { if (!event.isAutoRepeat) click() }
    Accessible.role: Accessible.CheckBox
    Accessible.name: text.length > 0 ? text : qsTr("Favourite")
    Accessible.checked: checked

    onCheckedChanged: if (checked && NeetechsTokens.motionPress > 0) pop.restart()

    contentItem: Item {
        Canvas {
            id: heart
            anchors.centerIn: parent
            width: NeetechsTokens.sizeIcon; height: NeetechsTokens.sizeIcon
            property color fillColor: root.checked ? NeetechsTokens.colorDanger : NeetechsTokens.colorTextSecond
            onFillColorChanged: requestPaint()
            onWidthChanged: requestPaint()
            onPaint: {
                const c = getContext("2d"), w = width, h = height
                c.reset()
                c.beginPath()
                c.moveTo(w / 2, h * 0.9)
                c.bezierCurveTo(-w * 0.1, h * 0.5, w * 0.1, h * 0.05, w / 2, h * 0.3)
                c.bezierCurveTo(w * 0.9, h * 0.05, w * 1.1, h * 0.5, w / 2, h * 0.9)
                c.closePath()
                c.lineWidth = 1.6
                c.strokeStyle = fillColor
                c.fillStyle = fillColor
                if (root.checked) c.fill()
                c.stroke()
            }
            SequentialAnimation on scale {
                id: pop
                running: false
                NumberAnimation { to: NeetechsTokens.squashStretch; duration: NeetechsTokens.motionPress; easing.type: Easing.OutCubic }
                NumberAnimation { to: 1; duration: NeetechsTokens.motionFeedback * 2; easing.type: Easing.OutBack }
            }
            Connections { target: root; function onCheckedChanged() { heart.requestPaint() } }
        }
    }
    background: Rectangle {
        radius: NeetechsTokens.radiusSmall
        color: root.down ? NeetechsTokens.colorPressed : root.hovered ? NeetechsTokens.colorHover : "transparent"
        border.width: root.visualFocus ? 2 : 0
        border.color: NeetechsTokens.colorFocus
    }
}
