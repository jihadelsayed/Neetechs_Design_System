// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

/** Type roles. Hierarchy comes from size, weight and colour together, never size alone. */
@Composable
fun NtDisplay(text: String, modifier: Modifier = Modifier) = BasicText(
    text, modifier.semantics { heading() },
    style = TextStyle(color = Neetechs.colors.text, fontSize = NeetechsTokens.fontDisplay.sp, lineHeight = 34.sp, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.4).sp),
)

@Composable
fun NtHeading(text: String, modifier: Modifier = Modifier) = BasicText(
    text, modifier.semantics { heading() },
    style = TextStyle(color = Neetechs.colors.text, fontSize = NeetechsTokens.fontTitle.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.1).sp),
)

@Composable
fun NtBody(text: String, modifier: Modifier = Modifier, secondary: Boolean = false) = BasicText(
    text, modifier,
    style = TextStyle(color = if (secondary) Neetechs.colors.textSecondary else Neetechs.colors.text, fontSize = 16.sp, lineHeight = 24.sp),
)

@Composable
fun NtCaption(text: String, modifier: Modifier = Modifier, color: Color = Neetechs.colors.textMuted) = BasicText(
    text, modifier, style = TextStyle(color = color, fontSize = NeetechsTokens.fontCaption.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium),
)

/** A raised container. One depth strategy for the whole library: a tonal fill plus a hairline ring, no drop shadows. */
@Composable
fun NtCard(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val colors = Neetechs.colors
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp + 4.dp)
    Column(
        modifier.fillMaxWidth().clip(shape).background(colors.raised).border(1.dp, colors.line, shape)
            .padding(NeetechsTokens.spaceLg.dp),
        verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp),
    ) { content() }
}

/** A round tile carrying the first letter of [name]: identifies a record without an icon set. Hidden from screen readers. */
@Composable
fun NtMonogram(name: String, modifier: Modifier = Modifier, size: Dp = 44.dp) {
    val colors = Neetechs.colors
    Box(
        modifier.size(size).clip(RoundedCornerShape(size / 3)).background(colors.inset).border(1.dp, colors.line, RoundedCornerShape(size / 3))
            .clearAndSetSemantics { },
        contentAlignment = Alignment.Center,
    ) {
        BasicText(
            name.trim().take(1).uppercase().ifEmpty { "·" },
            style = TextStyle(color = colors.accentText, fontSize = 18.sp, fontWeight = FontWeight.SemiBold),
        )
    }
}

/** Pill for filters. At least 48dp tall so it is a real touch target; selected is shown by fill, not colour alone (weight changes too). */
@Composable
fun NtChip(text: String, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val colors = Neetechs.colors
    val shape = CircleShape
    Box(
        modifier.defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp).clip(shape)
            .background(if (selected) colors.accent else colors.inset)
            .border(1.dp, if (selected) colors.accent else colors.line, shape)
            .clickable(role = Role.Tab, onClick = onClick)
            .padding(horizontal = NeetechsTokens.spaceLg.dp),
        contentAlignment = Alignment.Center,
    ) {
        BasicText(text, style = TextStyle(
            color = if (selected) colors.onAccent else colors.textSecondary,
            fontSize = NeetechsTokens.fontBody.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
        ))
    }
}

enum class NtTone { Neutral, Warning, Danger, Success }

/** An inline notice. The tone tints the fill and the text; the words always carry the meaning too. */
@Composable
fun NtBanner(text: String, modifier: Modifier = Modifier, tone: NtTone = NtTone.Neutral, action: (@Composable () -> Unit)? = null) {
    val colors = Neetechs.colors
    val ink = when (tone) {
        NtTone.Neutral -> colors.textSecondary
        NtTone.Warning -> colors.warning
        NtTone.Danger -> colors.danger
        NtTone.Success -> colors.success
    }
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    Row(
        modifier.fillMaxWidth().clip(shape).background(colors.surface).border(1.dp, ink.copy(alpha = 0.35f), shape)
            // Without an action the banner is one readable node; with one, the action stays its own target.
            .then(if (action == null) Modifier.semantics(mergeDescendants = true) { } else Modifier)
            .padding(horizontal = NeetechsTokens.spaceMd.dp, vertical = NeetechsTokens.spaceSm.dp),
        horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(ink).clearAndSetSemantics { })
        BasicText(text, Modifier.weight(1f), style = TextStyle(color = ink, fontSize = NeetechsTokens.fontBody.sp, lineHeight = 20.sp))
        action?.invoke()
    }
}


/**
 * A screen's title row: a large title with actions at the trailing edge, so the primary thing a person does is
 * always at the same place. Mirrors automatically in right-to-left languages.
 */
@Composable
fun NtScreenHeader(title: String, modifier: Modifier = Modifier, actions: @Composable () -> Unit = {}) {
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        NtDisplay(title)
        Row(horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp), verticalAlignment = Alignment.CenterVertically) { actions() }
    }
}

/** First-run and empty lists: a drawn mark, one line about the situation, one line about what to do, an optional action. */
@Composable
fun NtEmptyState(title: String, body: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    val colors = Neetechs.colors
    Column(modifier.fillMaxWidth().padding(vertical = NeetechsTokens.spaceXxl.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp)) {
        val ring = colors.accent
        val faint = colors.line
        Canvas(Modifier.size(96.dp).clearAndSetSemantics { }) {
            val c = Offset(size.width / 2, size.height / 2)
            drawCircle(faint, radius = size.minDimension / 2, style = Stroke(2.dp.toPx()))
            drawCircle(faint, radius = size.minDimension / 2 - 10.dp.toPx(), style = Stroke(2.dp.toPx()))
            // Padlock: shackle and body.
            val w = 28.dp.toPx(); val h = 22.dp.toPx()
            drawArc(ring, 180f, 180f, false, Offset(c.x - w * 0.32f, c.y - h - 2.dp.toPx()), Size(w * 0.64f, h * 0.9f), style = Stroke(3.dp.toPx()))
            drawRoundRect(ring, Offset(c.x - w / 2, c.y - 6.dp.toPx()), Size(w, h), androidx.compose.ui.geometry.CornerRadius(6.dp.toPx()))
            drawCircle(colors.surface, radius = 3.dp.toPx(), center = Offset(c.x, c.y + 5.dp.toPx()))
        }
        NtHeading(title)
        Box(Modifier.padding(horizontal = NeetechsTokens.spaceLg.dp)) {
            BasicText(body, style = TextStyle(color = colors.textSecondary, fontSize = NeetechsTokens.fontSubtitle.sp, lineHeight = 22.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center))
        }
        action?.invoke()
    }
}

/** A tappable row that leads somewhere: monogram, label and a chevron that points the reading direction (mirrored in RTL). */
@Composable
fun NtNavRow(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, monogram: String = text) {
    val colors = Neetechs.colors
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp + 4.dp)
    val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
    Row(
        modifier.fillMaxWidth().defaultMinSize(minHeight = 64.dp).clip(shape).background(colors.raised).border(1.dp, colors.line, shape)
            .clickable(role = Role.Button, onClick = onClick).padding(horizontal = NeetechsTokens.spaceMd.dp, vertical = NeetechsTokens.spaceSm.dp),
        horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        NtMonogram(monogram, size = 40.dp)
        BasicText(text, Modifier.weight(1f), style = TextStyle(color = colors.text, fontSize = 16.sp, fontWeight = FontWeight.Medium))
        val tint = colors.textMuted
        Canvas(Modifier.size(12.dp).clearAndSetSemantics { }) {
            val w = size.width; val h = size.height
            val x0 = if (rtl) w * 0.75f else w * 0.25f
            val x1 = if (rtl) w * 0.25f else w * 0.75f
            val p = androidx.compose.ui.graphics.Path().apply { moveTo(x0, h * 0.1f); lineTo(x1, h / 2); lineTo(x0, h * 0.9f) }
            drawPath(p, tint, style = Stroke(2.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round, join = androidx.compose.ui.graphics.StrokeJoin.Round))
        }
    }
}
