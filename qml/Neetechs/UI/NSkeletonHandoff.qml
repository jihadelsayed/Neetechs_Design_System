// SPDX-License-Identifier: MIT
import QtQuick

// Shows a placeholder until real content is ready, then cross-fades to it. Both share one cell, so
// the size never changes. Set `loaded` only when the data has actually arrived. The placeholder is
// hidden from assistive technology and input once loaded.
Item {
    id: root
    property bool loaded: false
    default property alias content: contentHolder.data
    property alias skeleton: skeletonHolder.data

    implicitWidth: Math.max(contentHolder.childrenRect.width, skeletonHolder.childrenRect.width)
    implicitHeight: Math.max(contentHolder.childrenRect.height, skeletonHolder.childrenRect.height)

    Item {
        id: contentHolder
        objectName: "content"
        anchors.fill: parent
        opacity: root.loaded ? 1 : 0
        enabled: root.loaded
        Behavior on opacity { NumberAnimation { duration: NeetechsTokens.motionClose } }
    }
    Item {
        id: skeletonHolder
        objectName: "skeleton"
        anchors.fill: parent
        opacity: root.loaded ? 0 : 1
        visible: opacity > 0
        Accessible.ignored: true
        Behavior on opacity { NumberAnimation { duration: NeetechsTokens.motionFeedback } }
    }
}
