package com.neetechs.ui

import com.neetechs.ui.tokens.NeetechsColorToken
import com.neetechs.ui.tokens.NeetechsScheme
import com.neetechs.ui.tokens.NeetechsTokens as T
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.pow

/** WCAG 2.2 contrast of the text/background pairs components actually use, in every scheme. */
class ContrastTest {
    private fun channel(v: Int): Double { val c = v / 255.0; return if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4) }
    private fun luminance(argb: Long): Double =
        0.2126 * channel(((argb shr 16) and 255).toInt()) + 0.7152 * channel(((argb shr 8) and 255).toInt()) + 0.0722 * channel((argb and 255).toInt())
    private fun ratio(a: Long, b: Long): Double {
        val x = luminance(a); val y = luminance(b)
        return (maxOf(x, y) + 0.05) / (minOf(x, y) + 0.05)
    }

    /** text token, background token, minimum ratio: 4.5 for normal text, 3 for large text and UI components. */
    private val pairs: List<Triple<Pair<String, NeetechsColorToken>, Pair<String, NeetechsColorToken>, Double>> = listOf(
        Triple("text" to T.colorText, "surface" to T.colorSurface, 4.5),
        Triple("text" to T.colorText, "raised" to T.colorRaised, 4.5),
        Triple("text" to T.colorText, "inset" to T.colorInset, 4.5),
        Triple("textSecond" to T.colorTextSecond, "surface" to T.colorSurface, 4.5),
        Triple("textSecond" to T.colorTextSecond, "raised" to T.colorRaised, 4.5),
        Triple("textMuted" to T.colorTextMuted, "surface" to T.colorSurface, 4.5),
        Triple("textMuted" to T.colorTextMuted, "inset" to T.colorInset, 4.5),
        Triple("accentText" to T.colorAccentText, "surface" to T.colorSurface, 4.5),
        Triple("danger" to T.colorDanger, "surface" to T.colorSurface, 4.5),
        Triple("danger" to T.colorDanger, "raised" to T.colorRaised, 4.5),
        Triple("success" to T.colorSuccess, "surface" to T.colorSurface, 4.5),
        Triple("warning" to T.colorWarning, "surface" to T.colorSurface, 4.5),
        Triple("onViolet" to T.colorOnViolet, "violet" to T.colorViolet, 4.5),
        Triple("accentText" to T.colorAccentText, "inset" to T.colorInset, 4.5),
        Triple("textSecond" to T.colorTextSecond, "inset" to T.colorInset, 4.5),
        Triple("textMuted" to T.colorTextMuted, "raised" to T.colorRaised, 4.5),
        Triple("accentText" to T.colorAccentText, "raised" to T.colorRaised, 4.5),
        Triple("onViolet" to T.colorOnViolet, "violetPress" to T.colorVioletPress, 4.5),
        Triple("accentText" to T.colorAccentText, "selected" to T.colorSelected, 3.0),
        Triple("focus" to T.colorFocus, "surface" to T.colorSurface, 3.0),
        Triple("focus" to T.colorFocus, "inset" to T.colorInset, 3.0),
    )

    @Test fun everyUsedPairMeetsWcagInEveryScheme() {
        val failures = mutableListOf<String>()
        for (scheme in NeetechsScheme.entries) for ((fg, bg, min) in pairs) {
            val r = ratio(fg.second.argb(scheme), bg.second.argb(scheme))
            if (r < min) failures += "$scheme ${fg.first} on ${bg.first}: %.2f < %.1f".format(r, min)
        }
        assertTrue("Contrast failures:\n" + failures.joinToString("\n"), failures.isEmpty())
    }

    /** Tiles, tags and the danger button put ink on a 10% tint of itself over a raised surface. */
    @Test fun inkOnItsOwnTintIsReadableInEveryScheme() {
        fun mix(ink: Long, base: Long): Long = listOf(16, 8, 0).fold(0xFF000000L) { out, shift ->
            val a = (ink shr shift) and 255; val b = (base shr shift) and 255
            out or (Math.round(a * 0.10 + b * 0.90) shl shift)
        }
        val inks = listOf("accentText" to T.colorAccentText, "warning" to T.colorWarning, "danger" to T.colorDanger, "success" to T.colorSuccess, "textSecond" to T.colorTextSecond)
        val failures = NeetechsScheme.entries.flatMap { s -> inks.mapNotNull { (name, token) ->
            val r = ratio(token.argb(s), mix(token.argb(s), T.colorRaised.argb(s)))
            if (r < if (name == "success") 3.0 else 4.5) "$s $name on its tint: %.2f".format(r) else null
        } }
        assertTrue(failures.joinToString("\n"), failures.isEmpty())
    }

    @Test fun theContrastFormulaMatchesKnownValues() {
        assertTrue(kotlin.math.abs(ratio(0xFF000000L, 0xFFFFFFFFL) - 21.0) < 0.01)
        assertTrue(kotlin.math.abs(ratio(0xFF777777L, 0xFFFFFFFFL) - 4.48) < 0.02)   // the classic #777 on white
    }

    @Test fun disabledTextIsExemptButStillDistinguishableFromTheBackground() {
        for (scheme in NeetechsScheme.entries) {
            val r = ratio(T.colorTextDisabled.argb(scheme), T.colorSurface.argb(scheme))
            assertTrue("$scheme disabled text %.2f".format(r), r >= 1.6)
        }
    }
}
