// SPDX-License-Identifier: MIT
.pragma library

// Where the keyboard goes back to when a dialog or menu closes. Qt leaves it with nobody in a plain window.
// `window` is the attached Window object, `overlay` the item that holds the popups.
let outside = null // the last place that was not itself in a popup

function remember(window, overlay) {
    const item = window.activeFocusItem
    let up = item
    while (up && up !== overlay) up = up.parent
    // Opened from another popup, such as a menu: that one is closing.
    if (up && outside && outside.window === window.window) return outside
    // A list keeps the keyboard on one of its rows, and the row may be gone by then.
    let view = item
    while (view && !view.activeFocusOnTab) view = view.parent
    const place = { item: item, view: view, window: window.window }
    if (!up) outside = place
    return place
}

function giveBack(place, window) {
    const now = window.activeFocusItem
    if (!place || (now && now !== window.contentItem)) return // someone else has it already
    const item = place.item && place.item.visible ? place.item : place.view
    if (item && item.visible) item.forceActiveFocus(4) // Qt.PopupFocusReason
}
