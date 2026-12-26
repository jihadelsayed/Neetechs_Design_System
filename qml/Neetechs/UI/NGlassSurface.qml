// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Effects

// Capability-aware glass panel (DS-005). Always legible: without translucency (performance profile,
// reduced motion, high contrast) it is the opaque surface. With translucency it uses glassAlpha.
// Optional in-scene blur: set blurSource to the Item drawn behind this panel; blur only runs when the
// profile allows it. This never blurs other windows; compositor blur belongs to the host.
Item {
    id: root
    property Item blurSource: null
    property color color: NeetechsTokens.colorSurface
    property real radius: NeetechsTokens.radiusPanel
    property real alpha: NeetechsTokens.effectGlassAlpha   // used only when translucent
    readonly property bool translucent: NeetechsTokens.translucency
    readonly property bool blurred: NeetechsTokens.blurAllowed && blurSource !== null
    default property alias content: inner.data

    Loader {
        anchors.fill: parent
        active: root.blurred
        sourceComponent: Item {
            ShaderEffectSource {
                id: snap
                anchors.fill: parent
                sourceItem: root.blurSource
                sourceRect: root.blurSource ? root.mapToItem(root.blurSource, 0, 0, root.width, root.height) : Qt.rect(0, 0, 0, 0)
                live: true
                visible: false
            }
            MultiEffect {
                anchors.fill: parent
                source: snap
                blurEnabled: true
                blur: 1.0
                blurMax: NeetechsTokens.effectGlassBlurRadius
            }
        }
    }
    Rectangle {
        anchors.fill: parent
        radius: root.radius
        color: Qt.rgba(root.color.r, root.color.g, root.color.b, root.translucent ? root.alpha : 1)
        border.width: 1
        border.color: NeetechsTokens.colorLineStrong
        Behavior on color { ColorAnimation { duration: NeetechsTokens.motionFeedback } }
    }
    Item {
        id: inner
        anchors.fill: parent
    }
}
