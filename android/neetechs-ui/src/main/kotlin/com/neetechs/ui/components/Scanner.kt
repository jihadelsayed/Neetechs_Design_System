// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.theme.Neetechs

/** The square a code belongs in: centred, at most [largest], and never closer than 24 to an edge. */
internal fun scanWindow(size: Size, largest: Float, margin: Float = 24f): Rect {
    val side = minOf(size.width * 0.72f, size.width - 2 * margin, size.height - 2 * margin, largest).coerceAtLeast(0f)
    return Rect(Offset((size.width - side) / 2, (size.height - side) / 2), Size(side, side))
}

/**
 * Laid over a camera picture: everything outside the square is dimmed and four corners mark where to aim. The corners close in
 * once when a code was [found]. It is the same over any picture, so it does not follow the light or dark theme. It is decoration;
 * the app says in words what to scan.
 */
@Composable
fun NtScanFrame(modifier: Modifier = Modifier, found: Boolean = false) {
    val size by animateFloatAsState(if (found) 0.92f else 1f, Neetechs.motion.reveal(), label = "corners")
    Canvas(modifier) {
        val w = scanWindow(this.size, 280.dp.toPx(), 24.dp.toPx())
        val r = CornerRadius(28.dp.toPx())
        drawPath(Path().apply { fillType = PathFillType.EvenOdd; addRect(Rect(Offset.Zero, this@Canvas.size)); addRoundRect(RoundRect(w, r)) }, Color.Black.copy(alpha = 0.56f))
        val arm = r.x + 20.dp.toPx()
        val corner = Path().apply { moveTo(w.left, w.top + arm); lineTo(w.left, w.top + r.y); arcTo(Rect(w.left, w.top, w.left + 2 * r.x, w.top + 2 * r.y), 180f, 90f, false); lineTo(w.left + arm, w.top) }
        scale(size, size, w.center) {
            for ((x, y) in listOf(1f to 1f, -1f to 1f, 1f to -1f, -1f to -1f)) scale(x, y, w.center) { drawPath(corner, Color.White, style = Stroke(4.dp.toPx(), cap = StrokeCap.Round)) }
        }
    }
}

/**
 * A short number two screens show so a person can compare them. Large, in two halves, left to right in every language, and read
 * digit by digit by a screen reader. It breaks between the halves when text is large and never shrinks.
 */
@Composable
fun NtDigits(digits: String, modifier: Modifier = Modifier) {
    val style = TextStyle(color = Neetechs.colors.text, fontSize = 48.sp, lineHeight = 56.sp, fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum", textDirection = TextDirection.Ltr, textAlign = TextAlign.Center)
    val measurer = rememberTextMeasurer()
    BoxWithConstraints(modifier.fillMaxWidth().clearAndSetSemantics { contentDescription = digits.toList().joinToString(" ") }, contentAlignment = Alignment.Center) {
        val halves = digits.chunked((digits.length + 1) / 2)
        val one = halves.joinToString(" ")
        BasicText(if (measurer.measure(one, style, softWrap = false).size.width <= constraints.maxWidth) one else halves.joinToString("\n"), style = style)
    }
}
