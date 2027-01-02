// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.horizontalDrag
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens
import kotlin.math.roundToInt

/** A search box for the canvas of a list screen: the icon and placeholder say what it is, so it needs no label above it. */
@Composable
fun NtSearchField(value: String, onValueChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier, fieldModifier: Modifier = Modifier) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp + 2.dp)
    Row(
        modifier.fillMaxWidth().defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp).clip(shape).background(colors.raised)
            .border(if (focused) 2.dp else 1.dp, if (focused) colors.focus else colors.line, shape).padding(start = NeetechsTokens.spaceMd.dp),
        horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        NtIcon(NtIcons.Search, tint = colors.textMuted)
        BasicTextField(
            value, onValueChange, singleLine = true, interactionSource = source, cursorBrush = SolidColor(colors.accentText),
            textStyle = TextStyle(color = colors.text, fontSize = 16.sp),
            modifier = fieldModifier.weight(1f).defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp).semantics { contentDescription = placeholder },
            decorationBox = { inner ->
                Box(contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) BasicText(placeholder, Modifier.clearAndSetSemantics { }, maxLines = 1,
                        overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, style = TextStyle(color = colors.textMuted, fontSize = 16.sp))
                    inner()
                }
            },
        )
        if (value.isNotEmpty()) NtIconButton(NtIcons.Close, LocalNtStrings.current.clear, { onValueChange("") }, tint = colors.textMuted)
    }
}

/** A whole-number slider. It follows the finger exactly and can be stepped by a screen reader. Mirrors in right-to-left layouts. */
@Composable
fun NtSlider(value: Int, onValueChange: (Int) -> Unit, range: IntRange, label: String, modifier: Modifier = Modifier) {
    val colors = Neetechs.colors
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val change by rememberUpdatedState(onValueChange)
    val span = (range.last - range.first).coerceAtLeast(1)
    Box(
        modifier.fillMaxWidth().height(NeetechsTokens.sizeTouchHit.dp)
            .semantics {
                contentDescription = label
                stateDescription = value.toString()
                progressBarRangeInfo = ProgressBarRangeInfo(value.toFloat(), range.first.toFloat()..range.last.toFloat(), span - 1)
                setProgress { change(it.roundToInt().coerceIn(range)); true }
            }
            .pointerInput(range, rtl) {
                val inset = 14.dp.toPx()
                fun at(x: Float): Int {
                    val share = ((x - inset) / (size.width - 2 * inset)).coerceIn(0f, 1f)
                    return range.first + ((if (rtl) 1 - share else share) * span).roundToInt()
                }
                awaitEachGesture {
                    val down = awaitFirstDown()
                    change(at(down.position.x))
                    horizontalDrag(down.id) { it.consume(); change(at(it.position.x)) }
                }
            }
            .drawBehind {
                val inset = 14.dp.toPx()
                val y = size.height / 2
                val share = (value - range.first).toFloat() / span
                val start = if (rtl) size.width - inset else inset
                val end = if (rtl) inset else size.width - inset
                val thumb = start + (end - start) * share
                drawLine(colors.lineStrong, Offset(start, y), Offset(end, y), 6.dp.toPx(), StrokeCap.Round)
                drawLine(colors.accent, Offset(start, y), Offset(thumb, y), 6.dp.toPx(), StrokeCap.Round)
                drawCircle(colors.accent, 12.dp.toPx(), Offset(thumb, y))
                drawCircle(colors.onAccent, 5.dp.toPx(), Offset(thumb, y))
            },
    )
}

/** Filled segments out of [total], for a strength or level. Say the level in words next to it. */
@Composable
fun NtMeter(filled: Int, total: Int, tone: NtTone, modifier: Modifier = Modifier) {
    val colors = Neetechs.colors
    val ink = when (tone) { NtTone.Neutral -> colors.accentText; NtTone.Warning -> colors.warning; NtTone.Danger -> colors.danger; NtTone.Success -> colors.success }
    Row(modifier.fillMaxWidth().clearAndSetSemantics { }, horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceXs.dp)) {
        repeat(total) { Box(Modifier.weight(1f).height(4.dp).clip(CircleShape).background(if (it < filled) ink else colors.line)) }
    }
}
