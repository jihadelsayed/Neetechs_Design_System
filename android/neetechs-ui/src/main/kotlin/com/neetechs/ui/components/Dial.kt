// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.neetechs.ui.theme.Neetechs
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * The vault dial: a ring of gear ticks from the Neetechs mark. [fraction] lights that share of the ring clockwise from
 * the top, so it is a gauge; null draws the plain ring as a frame. Always state the value in text beside it.
 */
@Composable
fun NtDial(
    fraction: Float?, modifier: Modifier = Modifier, size: Dp = 88.dp, ticks: Int = 40,
    lit: Color = Neetechs.colors.accentText, unlit: Color = Neetechs.colors.lineStrong,
    content: @Composable () -> Unit = {},
) {
    val shown by animateFloatAsState(fraction?.coerceIn(0f, 1f) ?: 0f, Neetechs.motion.reveal(), label = "dial")
    Box(modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize().clearAndSetSemantics { }) {
            val outer = this.size.minDimension / 2
            val length = outer * 0.15f
            val width = outer * 0.055f
            val on = (shown * ticks).roundToInt()
            for (i in 0 until ticks) {
                val angle = Math.toRadians(i * 360.0 / ticks - 90)
                val direction = Offset(cos(angle).toFloat(), sin(angle).toFloat())
                // Every fifth tick is longer, like the teeth of the gear and the marks of a safe dial.
                val inner = outer - width - if (i % 5 == 0) length * 1.35f else length
                drawLine(if (i < on) lit else unlit, center + direction * inner, center + direction * (outer - width), width, StrokeCap.Round)
            }
        }
        content()
    }
}
