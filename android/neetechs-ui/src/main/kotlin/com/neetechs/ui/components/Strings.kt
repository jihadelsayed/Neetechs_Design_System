// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf

/** The few words the library itself speaks, mostly to screen readers. An app passes its translations to NeetechsTheme. */
@Immutable
data class NtStrings(
    val back: String = "Back", val clear: String = "Clear", val show: String = "Show", val hide: String = "Hide",
    val more: String = "More options", val dismiss: String = "Dismiss",
    val working: String = "Working", val done: String = "Done", val failed: String = "Failed", val cancelled: String = "Cancelled",
    val progress: String = "Progress", val notSet: String = "Not set",
)

val LocalNtStrings = staticCompositionLocalOf { NtStrings() }
