// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls

// Between the groups of an NMenu.
MenuSeparator {
    height: visible ? implicitHeight : 0
    topPadding: 4; bottomPadding: 4; leftPadding: 8; rightPadding: 8
    contentItem: Rectangle { implicitHeight: 1; color: NeetechsTokens.colorLine }
}
