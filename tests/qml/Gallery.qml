import QtQuick
import QtQuick.Controls
import Neetechs.UI

// SPDX-License-Identifier: MIT
// Test gallery: every shared component in one adaptive page. Not shipped.
Rectangle {
    id: page
    Component.onCompleted: if (typeof galleryScheme !== "undefined") { NeetechsTokens.scheme = galleryScheme; NeetechsTokens.profile = galleryProfile }
    LayoutMirroring.enabled: Qt.application.layoutDirection === Qt.RightToLeft
    LayoutMirroring.childrenInherit: true
    color: NeetechsTokens.colorSurface
    property var destinations: [
        { id: "home", label: qsTr("Home"), icon: "go-home-symbolic" },
        { id: "apps", label: qsTr("Apps"), icon: "view-app-grid-symbolic" },
        { id: "files", label: qsTr("Files"), icon: "folder-symbolic" },
        { id: "recent", label: qsTr("Recent"), icon: "document-open-recent-symbolic" },
        { id: "settings", label: qsTr("Settings"), icon: "preferences-system-symbolic" }
    ]
    readonly property string sizeClass: NeetechsTokens.sizeClass(width)
    readonly property string navMode: NeetechsTokens.navMode(width)

    NNavBar {
        id: nav
        mode: page.navMode
        items: page.destinations
        width: vertical ? implicitWidth : page.width
        height: vertical ? page.height : implicitHeight
        anchors.left: vertical ? parent.left : undefined
        anchors.top: vertical ? parent.top : undefined
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 0
        y: vertical ? 0 : page.height - height
        onActivated: (id) => title.text = qsTr("Destination: %1").arg(id)
    }
    Flickable {
        id: content
        anchors { left: nav.vertical ? nav.right : parent.left; right: parent.right; top: parent.top; bottom: nav.vertical ? parent.bottom : nav.top }
        contentWidth: width
        contentHeight: column.implicitHeight + 2 * NeetechsTokens.spaceXl
        clip: true
        Column {
            id: column
            x: NeetechsTokens.spaceXl; y: NeetechsTokens.spaceXl
            width: content.width - 2 * NeetechsTokens.spaceXl
            spacing: NeetechsTokens.spaceLg
            Text {
                id: title
                textFormat: Text.PlainText
                text: qsTr("Home") + " · " + page.sizeClass
                width: parent.width; wrapMode: Text.Wrap
                font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontTitle; font.weight: Font.DemiBold
                color: NeetechsTokens.colorText
            }
            NSearchField { objectName: "search"; width: parent.width; placeholder: qsTr("Search apps, files and settings") }
            Flow {
                width: parent.width; spacing: NeetechsTokens.spaceSm
                NButton { text: qsTr("Open") }
                NButton { text: qsTr("Install updates"); variant: "accent" }
                NButton { text: qsTr("Cancel"); variant: "subtle" }
                NButton { text: qsTr("Delete"); danger: true; iconName: "edit-delete-symbolic" }
                NButton { text: qsTr("Unavailable"); enabled: false }
            }
            Flow {
                width: parent.width; spacing: NeetechsTokens.spaceSm
                NTile { text: qsTr("Wi-Fi"); detail: qsTr("Home network"); iconName: "network-wireless-symbolic"; on: true; opens: true }
                NTile { text: qsTr("Bluetooth"); detail: qsTr("No adapter"); iconName: "bluetooth-symbolic"; available: false }
                NTile { text: qsTr("Do not disturb"); detail: qsTr("Off"); iconName: "notifications-disabled-symbolic" }
            }
            NSwitch { text: qsTr("Reduce motion"); checked: true; width: parent.width }
            NSwitch { text: qsTr("Show recent activity in the launcher and search results"); width: parent.width }
            NSlider { width: Math.min(parent.width, 360); value: 60 }
            Flow {
                width: parent.width; spacing: NeetechsTokens.spaceLg
                NCheckBox { text: qsTr("Checked"); checked: true }
                NCheckBox { text: qsTr("Partly"); tristate: true; checkState: Qt.PartiallyChecked }
                NCheckBox { text: qsTr("Unavailable"); enabled: false }
                NRadioButton { text: qsTr("One"); checked: true }
                NRadioButton { text: qsTr("Two") }
            }
            NProgressBar { width: Math.min(parent.width, 360); value: 0.4 }
            NProgressBar { width: Math.min(parent.width, 360); indeterminate: true }
            NTabBar {
                width: Math.min(parent.width, 420)
                NTabButton { text: qsTr("General") }
                NTabButton { text: qsTr("Privacy") }
                NTabButton { text: qsTr("Advanced") }
            }
            Item {
                width: Math.min(parent.width, 360); height: 120
                Rectangle { id: backdrop; anchors.fill: parent; radius: 12
                    gradient: Gradient { orientation: Gradient.Horizontal; GradientStop { position: 0; color: NeetechsTokens.colorViolet } GradientStop { position: 1; color: NeetechsTokens.colorAmber } } }
                NGlassSurface {
                    anchors { fill: parent; margins: 20 }
                    blurSource: backdrop
                    Text { anchors.centerIn: parent; textFormat: Text.PlainText; text: qsTr("Glass surface"); color: NeetechsTokens.colorText; font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody }
                }
            }
            NFormField {
                width: Math.min(parent.width, 360); label: qsTr("Display name"); help: qsTr("Shown to other people.")
                NTextField { width: parent.width; placeholderText: qsTr("Your name") }
            }
            NFormField {
                width: Math.min(parent.width, 360); label: qsTr("Email"); error: qsTr("Enter an address with an @ sign.")
                NTextField { width: parent.width; text: "person"; invalid: true }
            }
            NBreadcrumbs { width: parent.width; items: [ {id: "home", label: qsTr("Home")}, {id: "docs", label: qsTr("Documents")}, {id: "r", label: qsTr("Reports from the last quarter")} ] }
            NPagination { width: parent.width; currentPage: 2; pageCount: 9; onPageRequested: (page) => currentPage = page }
            NButton { text: qsTr("Show details"); onClicked: drawer.open() }
            NDrawer {
                id: drawer; objectName: "drawer"
                Component.onCompleted: if (typeof galleryDrawer !== "undefined" && galleryDrawer) open()
                title: qsTr("Details")
                NListRow { width: parent.width; text: qsTr("Documents"); detail: qsTr("12 items"); iconName: "folder-symbolic" }
            }
            NComboBox { width: Math.min(parent.width, 260); model: [qsTr("Dark"), qsTr("Light"), qsTr("System")] }
            Column {
                width: Math.min(parent.width, 360)
                NListRow { width: parent.width; text: qsTr("Documents"); detail: qsTr("12 items"); iconName: "folder-symbolic"; selected: true }
                NListRow { width: parent.width; text: qsTr("Downloads"); iconName: "folder-symbolic" }
            }
            NToast { id: toast; objectName: "toast"; Component.onCompleted: show(qsTr("Saved"), "success") }
            NButton { text: qsTr("Delete file…"); onClicked: dialog.open() }
            NDialog {
                id: dialog; objectName: "dialog"
                Component.onCompleted: if (typeof galleryDialog !== "undefined" && galleryDialog) open()
                title: qsTr("Delete this file?"); message: qsTr("This cannot be undone.")
                footer: [ NButton { text: qsTr("Delete"); danger: true; onClicked: dialog.close() }, NButton { text: qsTr("Cancel"); onClicked: dialog.close() } ]
            }
            Text {
                textFormat: Text.PlainText
                width: parent.width; wrapMode: Text.Wrap
                // Mixed script and a long Swedish compound on purpose.
                text: qsTr("Inställningar för tillgänglighet och integritet — الإعدادات والخصوصية — Settings")
                font.family: NeetechsTokens.fontFamily; font.pixelSize: NeetechsTokens.fontBody; color: NeetechsTokens.colorTextSecond
            }
        }
    }
}
