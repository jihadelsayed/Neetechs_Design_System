// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.neetechs.ui.R
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

/** Icons that point along the reading direction; they flip in right-to-left layouts. The rest never mirror. */
private val Directional = setOf(NtIcons.Back, NtIcons.Chevron, NtIcons.Logout, NtIcons.External)

/** A decorative outline icon. Give the control around it the accessible name; use [NtIconButton] for a bare icon action. */
@Composable
fun NtIcon(icon: NtIcons, modifier: Modifier = Modifier, tint: Color = Neetechs.colors.textSecondary, size: Dp = NeetechsTokens.sizeIcon.dp) {
    val path = remember(icon) { PathParser().parsePathString(icon.pathData).toPath() }
    val mirror = icon in Directional && LocalLayoutDirection.current == LayoutDirection.Rtl
    Canvas(modifier.size(size).clearAndSetSemantics { }) {
        val unit = this.size.minDimension / 24f
        scale(if (mirror) -1f else 1f, 1f) {
            scale(unit, unit, androidx.compose.ui.geometry.Offset.Zero) {
                drawPath(path, tint, style = Stroke(1.75f, cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
        }
    }
}

/** A tinted tile that says what kind of thing a row is. The icon carries the meaning; the tint is the same for every kind. */
@Composable
fun NtIconTile(icon: NtIcons, modifier: Modifier = Modifier, size: Dp = 40.dp, tone: NtTone = NtTone.Neutral) {
    val colors = Neetechs.colors
    val ink = when (tone) {
        NtTone.Neutral -> colors.accentText
        NtTone.Warning -> colors.warning
        NtTone.Danger -> colors.danger
        NtTone.Success -> colors.success
    }
    Box(
        modifier.size(size).clip(RoundedCornerShape(size * 0.28f)).background(ink.copy(alpha = NtTint)),
        contentAlignment = Alignment.Center,
    ) { NtIcon(icon, tint = ink, size = size / 2) }
}

/** A bare icon action with a 48dp target. [label] is its accessible name and is always required. */
@Composable
fun NtIconButton(
    icon: NtIcons, label: String, onClick: () -> Unit, modifier: Modifier = Modifier,
    enabled: Boolean = true, filled: Boolean = false, tint: Color = Neetechs.colors.text,
) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    Box(
        modifier.size(NeetechsTokens.sizeTouchHit.dp).clip(CircleShape)
            .clickable(interactionSource = source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier.size(NeetechsTokens.sizeTouch.dp).clip(CircleShape)
                .background(if (filled) (if (pressed) colors.accentPressed else colors.accent) else if (pressed) colors.pressed else Color.Transparent),
            contentAlignment = Alignment.Center,
        ) { NtIcon(icon, tint = if (!enabled) colors.textDisabled else if (filled) colors.onAccent else tint, size = 22.dp) }
    }
}

/** The official Neetechs mark, unmodified. Decorative: the product name next to it is what is read out. */
@Composable
fun NtLogo(modifier: Modifier = Modifier, size: Dp = 64.dp) =
    Image(painterResource(R.drawable.nt_logo), null, modifier.size(size))

/** How much of its own colour sits behind tinted ink. ContrastTest checks every ink against this tint. */
internal const val NtTint = 0.10f
