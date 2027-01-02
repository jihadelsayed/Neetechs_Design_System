// SPDX-License-Identifier: MIT
package com.neetechs.ui.theme

import android.content.Context
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import com.neetechs.ui.components.LocalNtStrings
import com.neetechs.ui.components.NtStrings
import com.neetechs.ui.motion.NeetechsMotion
import com.neetechs.ui.tokens.NeetechsColorToken
import com.neetechs.ui.tokens.NeetechsScheme
import com.neetechs.ui.tokens.NeetechsTokens

private fun NeetechsColorToken.color(scheme: NeetechsScheme) = Color(argb(scheme))

/** Semantic colours for one scheme, from the shared generated tokens. [accent] overrides the brand accent. */
@Immutable
class NeetechsColors(val scheme: NeetechsScheme, accent: Color? = null) {
    val accent: Color = accent ?: NeetechsTokens.colorViolet.color(scheme)
    val accentPressed: Color = accent ?: NeetechsTokens.colorVioletPress.color(scheme)
    val onAccent = NeetechsTokens.colorOnViolet.color(scheme)
    val accentText = NeetechsTokens.colorAccentText.color(scheme)
    val surface = NeetechsTokens.colorSurface.color(scheme)
    val raised = NeetechsTokens.colorRaised.color(scheme)
    val inset = NeetechsTokens.colorInset.color(scheme)
    val text = NeetechsTokens.colorText.color(scheme)
    val textSecondary = NeetechsTokens.colorTextSecond.color(scheme)
    val textMuted = NeetechsTokens.colorTextMuted.color(scheme)
    val textDisabled = NeetechsTokens.colorTextDisabled.color(scheme)
    val line = NeetechsTokens.colorLine.color(scheme)
    val lineStrong = NeetechsTokens.colorLineStrong.color(scheme)
    val hover = NeetechsTokens.colorHover.color(scheme)
    val selected = NeetechsTokens.colorSelected.color(scheme)
    val pressed = NeetechsTokens.colorPressed.color(scheme)
    val focus = NeetechsTokens.colorFocus.color(scheme)
    val danger = NeetechsTokens.colorDanger.color(scheme)
    val success = NeetechsTokens.colorSuccess.color(scheme)
    val warning = NeetechsTokens.colorWarning.color(scheme)
}

internal val LocalNeetechsColors = compositionLocalOf { NeetechsColors(NeetechsScheme.Dark) }
internal val LocalNeetechsMotion = compositionLocalOf { NeetechsMotion(reduced = false) }

object Neetechs {
    val colors: NeetechsColors @Composable @ReadOnlyComposable get() = LocalNeetechsColors.current
    val motion: NeetechsMotion @Composable @ReadOnlyComposable get() = LocalNeetechsMotion.current
}

/**
 * Wrap a screen once. Defaults follow the system: dark/light from the system theme and reduced motion
 * from the system animation scale (0 = reduced). Pass explicit values to follow an in-app preference.
 * Layout direction (RTL) and font scale come from the platform and are never overridden here.
 */
@Composable
fun NeetechsTheme(
    scheme: NeetechsScheme = if (isSystemInDarkTheme()) NeetechsScheme.Dark else NeetechsScheme.Light,
    reducedMotion: Boolean = rememberSystemReducedMotion(),
    accent: Color? = null,
    strings: NtStrings = NtStrings(),
    content: @Composable () -> Unit,
) {
    val colors = remember(scheme, accent) { NeetechsColors(scheme, accent) }
    val motion = remember(reducedMotion) { NeetechsMotion(reducedMotion) }
    CompositionLocalProvider(LocalNeetechsColors provides colors, LocalNeetechsMotion provides motion, LocalNtStrings provides strings, content = content)
}

private fun Context.animationsDisabled(): Boolean =
    Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

/** True while the user has turned system animations off (Remove animations / animator scale 0). */
@Composable
fun rememberSystemReducedMotion(): Boolean {
    val context = LocalContext.current
    var reduced by remember { mutableStateOf(context.animationsDisabled()) }
    DisposableEffect(context) {
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                reduced = context.animationsDisabled()
            }
        }
        context.contentResolver.registerContentObserver(
            Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer,
        )
        onDispose { context.contentResolver.unregisterContentObserver(observer) }
    }
    return reduced
}
