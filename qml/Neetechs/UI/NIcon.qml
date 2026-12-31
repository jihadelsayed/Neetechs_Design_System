// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls.impl

// Themed icon. `icon` is a freedesktop icon name, an absolute file path or a qrc:/file: URL.
// `glyph` selects one of the line glyphs bundled with this module (icons/<glyph>.svg) and wins over `icon`.
// Set `tint` for monochrome (symbolic) icons; application icons keep their colours.
IconImage {
    id: root
    property string icon: ""
    property string glyph: ""
    property int size: NeetechsTokens.sizeIcon
    property bool tint: false
    property color tintColor: NeetechsTokens.colorText
    readonly property bool isGlyph: glyph.length > 0
    readonly property bool isFile: !isGlyph && icon.length > 0 && icon.charAt(0) === "/"
    readonly property bool isUrl: !isGlyph && (icon.indexOf("qrc:") === 0 || icon.indexOf("file:") === 0)
    sourceSize: Qt.size(size, size + (refresh ? 1 : 0))
    width: size
    height: size
    name: (isGlyph || isFile || isUrl) ? "" : icon
    source: isGlyph ? Qt.resolvedUrl("icons/" + glyph + ".svg") : isFile ? "file://" + icon : isUrl ? icon : ""
    color: tint ? tintColor : "transparent"
    Accessible.ignored: true

    // An icon made before it has a window is drawn for the sharpest screen of the computer, and Qt does not correct
    // that when the window is on another one: a jagged icon. A new size for a moment lets it choose again.
    property bool refresh: false
    onWindowChanged: {
        if (!Window.window || !Qt.application.screens.some(screen => screen.devicePixelRatio !== Screen.devicePixelRatio)) return
        refresh = true
        refresh = false
    }
}
