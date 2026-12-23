// SPDX-License-Identifier: MIT
import QtQuick

// Previous / next paging. currentPage starts at 1. The host loads the page and sets currentPage.
Flow {
    id: root
    property int currentPage: 1
    property int pageCount: 1
    signal pageRequested(int page)
    spacing: NeetechsTokens.spaceSm
    Accessible.role: Accessible.Grouping
    Accessible.name: qsTr("Pagination")
    NButton {
        text: qsTr("Previous")
        enabled: root.currentPage > 1
        onClicked: root.pageRequested(root.currentPage - 1)
    }
    Text {
        height: NeetechsTokens.hit
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
        text: qsTr("Page %1 of %2").arg(root.currentPage).arg(Math.max(1, root.pageCount))
        font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody
        color: NeetechsTokens.colorTextSecond
    }
    NButton {
        text: qsTr("Next")
        enabled: root.currentPage < root.pageCount
        onClicked: root.pageRequested(root.currentPage + 1)
    }
}
