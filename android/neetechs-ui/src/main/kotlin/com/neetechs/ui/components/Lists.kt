// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

/** Where a row sits in its group; it decides the rounded corners and whether a hairline follows. */
enum class NtRowPosition {
    First, Middle, Last, Single;

    companion object {
        fun of(index: Int, count: Int): NtRowPosition = when {
            count <= 1 -> Single
            index == 0 -> First
            index == count - 1 -> Last
            else -> Middle
        }
    }
}

private val GroupRadius = NeetechsTokens.radiusPanel.dp + 4.dp

private fun NtRowPosition.shape() = when (this) {
    NtRowPosition.Single -> RoundedCornerShape(GroupRadius)
    NtRowPosition.First -> RoundedCornerShape(topStart = GroupRadius, topEnd = GroupRadius)
    NtRowPosition.Last -> RoundedCornerShape(bottomStart = GroupRadius, bottomEnd = GroupRadius)
    NtRowPosition.Middle -> RoundedCornerShape(0.dp)
}

/** The title above a group of rows, with an optional trailing action. */
@Composable
fun NtSectionTitle(text: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Row(
        modifier.fillMaxWidth().defaultMinSize(minHeight = 40.dp).padding(start = NeetechsTokens.spaceXs.dp),
        horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically,
    ) {
        BasicText(text, Modifier.weight(1f).semantics { heading() },
            style = TextStyle(color = Neetechs.colors.textSecondary, fontSize = NeetechsTokens.fontBody.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold))
        action?.invoke()
    }
}

/**
 * One compact row of a grouped list. The whole row is the target; [trailing] is for a value, a badge or a single icon
 * action. Destructive actions belong in the detail screen or a menu, never on the row. [onLongClick] may open that menu.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun NtListRow(
    title: String, modifier: Modifier = Modifier, subtitle: String? = null, icon: NtIcons? = null, tone: NtTone = NtTone.Neutral,
    position: NtRowPosition = NtRowPosition.Single, onClick: (() -> Unit)? = null, onLongClick: (() -> Unit)? = null,
    onLongClickLabel: String? = null, chevron: Boolean = false, trailing: (@Composable () -> Unit)? = null,
) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    Column(modifier.fillMaxWidth().clip(position.shape()).background(colors.raised)) {
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = if (subtitle != null) 64.dp else 56.dp)
                .background(if (pressed) colors.hover else Color.Transparent)
                .then(if (onClick != null) Modifier.combinedClickable(source, null, role = Role.Button, onClick = onClick, onLongClick = onLongClick, onLongClickLabel = onLongClickLabel)
                    else Modifier.semantics(mergeDescendants = trailing == null) { })
                .padding(start = NeetechsTokens.spaceMd.dp, end = NeetechsTokens.spaceMd.dp,
                    top = NeetechsTokens.spaceSm.dp, bottom = NeetechsTokens.spaceSm.dp),
            horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            if (icon != null) NtIconTile(icon, tone = tone)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                // With large text, cutting a line off hides more than it saves.
                val large = androidx.compose.ui.platform.LocalDensity.current.fontScale > 1.3f
                BasicText(title, maxLines = if (large) 4 else 2, overflow = TextOverflow.Ellipsis,
                    style = TextStyle(color = colors.text, fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.Medium))
                if (subtitle != null) BasicText(subtitle, maxLines = if (large) Int.MAX_VALUE else 2, overflow = TextOverflow.Ellipsis,
                    style = TextStyle(color = colors.textMuted, fontSize = NeetechsTokens.fontBody.sp, lineHeight = 19.sp))
            }
            trailing?.invoke()
            if (chevron) NtIcon(NtIcons.Chevron, tint = colors.textMuted, size = 18.dp)
        }
        if (position == NtRowPosition.First || position == NtRowPosition.Middle)
            Box(Modifier.padding(start = if (icon != null) 64.dp else NeetechsTokens.spaceMd.dp).fillMaxWidth().height(1.dp).background(colors.line))
    }
}

/** A label over its value, for detail screens. [mono] is for keys, numbers and passwords where every character matters. */
@Composable
fun NtValueRow(
    label: String, value: String, modifier: Modifier = Modifier, valueModifier: Modifier = Modifier, mono: Boolean = false,
    position: NtRowPosition = NtRowPosition.Single, actions: (@Composable () -> Unit)? = null,
) {
    val colors = Neetechs.colors
    Column(modifier.fillMaxWidth().clip(position.shape()).background(colors.raised)) {
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = 64.dp)
                .padding(start = NeetechsTokens.spaceLg.dp, end = if (actions != null) NeetechsTokens.spaceXs.dp else NeetechsTokens.spaceLg.dp, top = NeetechsTokens.spaceSm.dp, bottom = NeetechsTokens.spaceSm.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f).semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                BasicText(label, style = TextStyle(color = colors.textMuted, fontSize = 13.sp, lineHeight = 18.sp))
                BasicText(value, valueModifier, style = TextStyle(color = colors.text, fontSize = 16.sp, lineHeight = 23.sp,
                    fontFamily = if (mono) FontFamily.Monospace else FontFamily.Default))
            }
            actions?.invoke()
        }
        if (position == NtRowPosition.First || position == NtRowPosition.Middle)
            Box(Modifier.padding(start = NeetechsTokens.spaceLg.dp).fillMaxWidth().height(1.dp).background(colors.line))
    }
}

/** A short status label, such as a count that needs attention. */
@Composable
fun NtTag(text: String, modifier: Modifier = Modifier, tone: NtTone = NtTone.Neutral) {
    val colors = Neetechs.colors
    val ink = when (tone) { NtTone.Neutral -> colors.textSecondary; NtTone.Warning -> colors.warning; NtTone.Danger -> colors.danger; NtTone.Success -> colors.success }
    BasicText(text, modifier.clip(RoundedCornerShape(50)).background(ink.copy(alpha = NtTint)).padding(horizontal = 10.dp, vertical = 3.dp),
        style = TextStyle(color = ink, fontSize = NeetechsTokens.fontCaption.sp, lineHeight = 16.sp, fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum"))
}

/** One option of a pick-one group. The check mark and the radio role both carry the selection. */
@Composable
fun NtChoiceRow(title: String, selected: Boolean, onSelect: () -> Unit, modifier: Modifier = Modifier, position: NtRowPosition = NtRowPosition.Single) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    Column(modifier.fillMaxWidth().clip(position.shape()).background(colors.raised)) {
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = 56.dp).background(if (pressed) colors.hover else Color.Transparent)
                .selectable(selected, source, null, role = Role.RadioButton, onClick = onSelect).padding(horizontal = NeetechsTokens.spaceLg.dp, vertical = NeetechsTokens.spaceSm.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(title, Modifier.weight(1f), style = TextStyle(color = colors.text, fontSize = 16.sp, lineHeight = 22.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium))
            if (selected) NtIcon(NtIcons.Check, tint = colors.accentText)
        }
        if (position == NtRowPosition.First || position == NtRowPosition.Middle)
            Box(Modifier.padding(start = NeetechsTokens.spaceLg.dp).fillMaxWidth().height(1.dp).background(colors.line))
    }
}

/** A setting that is on or off. The whole row toggles, and its title is the switch's name. */
@Composable
fun NtSwitchRow(title: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: Modifier = Modifier, position: NtRowPosition = NtRowPosition.Single) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val x by animateDpAsState(if (checked) 19.dp else 3.dp, Neetechs.motion.feedback(), label = "x")
    Column(modifier.fillMaxWidth().clip(position.shape()).background(colors.raised)) {
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = 56.dp).background(if (pressed) colors.hover else Color.Transparent)
                .toggleable(checked, source, null, role = Role.Switch, onValueChange = onCheckedChange).padding(horizontal = NeetechsTokens.spaceLg.dp, vertical = NeetechsTokens.spaceSm.dp),
            horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(title, Modifier.weight(1f), style = TextStyle(color = colors.text, fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.Medium))
            SwitchTrack(checked, x)
        }
        if (position == NtRowPosition.First || position == NtRowPosition.Middle)
            Box(Modifier.padding(start = NeetechsTokens.spaceLg.dp).fillMaxWidth().height(1.dp).background(colors.line))
    }
}

/**
 * A code people compare or write down: [groups] in equal columns, [perLine] to a line. Columns line up and keep their
 * order in right-to-left languages. It halves its columns instead of cutting a group when text is large.
 */
@Composable
fun NtCode(groups: List<String>, modifier: Modifier = Modifier, perLine: Int = 4) {
    val style = TextStyle(color = Neetechs.colors.text, fontSize = 20.sp, lineHeight = 32.sp, fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
        fontWeight = FontWeight.Medium, textDirection = androidx.compose.ui.text.style.TextDirection.Ltr, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    val measurer = androidx.compose.ui.text.rememberTextMeasurer()
    androidx.compose.foundation.layout.BoxWithConstraints(modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        fun lines(n: Int) = groups.chunked(n).joinToString("\n") { it.joinToString("  ") }
        val columns = (perLine downTo 1).filter { perLine % it == 0 }.first { it == 1 || measurer.measure(lines(it), style, softWrap = false).size.width <= constraints.maxWidth }
        BasicText(lines(columns), style = style)
    }
}
