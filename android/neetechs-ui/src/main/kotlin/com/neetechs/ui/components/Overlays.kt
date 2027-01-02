// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.rememberTransition
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

class NtMenuItem(val label: String, val icon: NtIcons, val danger: Boolean = false, val tag: String? = null, val onClick: () -> Unit)

/** Below the anchor and aligned to its trailing edge; above it when there is no room below. */
private class MenuPosition(private val gap: Int, private val onAbove: (Boolean) -> Unit) : PopupPositionProvider {
    override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
        val x = if (layoutDirection == LayoutDirection.Ltr) anchorBounds.right - popupContentSize.width else anchorBounds.left
        val above = anchorBounds.bottom + gap + popupContentSize.height > windowSize.height
        onAbove(above)
        val y = if (above) anchorBounds.top - gap - popupContentSize.height else anchorBounds.bottom + gap
        return IntOffset(x.coerceIn(0, (windowSize.width - popupContentSize.width).coerceAtLeast(0)), y.coerceAtLeast(0))
    }
}

/** A "more options" button with its menu. The menu grows out of the button, so it is clear what it belongs to. */
@Composable
fun NtMenuButton(items: List<NtMenuItem>, modifier: Modifier = Modifier, label: String = LocalNtStrings.current.more, icon: NtIcons = NtIcons.More) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val open = remember { MutableTransitionState(false) }
    var above by remember { mutableStateOf(false) }
    Box(modifier) {
        NtIconButton(icon, label, { open.targetState = true }, Modifier.testTag("menu"))
        if (open.currentState || open.targetState) {
            val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
            val gap = with(androidx.compose.ui.platform.LocalDensity.current) { 4.dp.roundToPx() }
            Popup(MenuPosition(gap) { above = it }, { open.targetState = false }, PopupProperties(focusable = true)) {
                val transition = rememberTransition(open, label = "menu")
                val shown by transition.animateFloat({ androidx.compose.animation.core.tween(if (motion.reduced) 0 else if (targetState) 180 else 130, easing = com.neetechs.ui.motion.EaseOutStrong) }, label = "shown") { if (it) 1f else 0f }
                val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp + 2.dp)
                Column(
                    Modifier.graphicsLayer {
                        alpha = shown; val s = 0.95f + 0.05f * shown; scaleX = s; scaleY = s
                        transformOrigin = TransformOrigin(if (rtl) 0f else 1f, if (above) 1f else 0f)
                    }.padding(8.dp).shadow(12.dp, shape).clip(shape).background(colors.raised).border(1.dp, colors.line, shape)
                        .width(IntrinsicSize.Max).widthIn(min = 200.dp, max = 320.dp).padding(vertical = NeetechsTokens.spaceXs.dp),
                ) {
                    items.forEach { item ->
                        val ink = if (item.danger) colors.danger else colors.text
                        Row(
                            Modifier.fillMaxWidth().defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp)
                                .clickable(role = Role.Button) { open.targetState = false; item.onClick() }
                                .then(item.tag?.let { Modifier.testTag(it) } ?: Modifier)
                                .padding(horizontal = NeetechsTokens.spaceLg.dp),
                            horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
                        ) {
                            NtIcon(item.icon, tint = ink)
                            BasicText(item.label, style = TextStyle(color = ink, fontSize = 16.sp, lineHeight = 22.sp))
                        }
                    }
                }
            }
        }
    }
}

/**
 * A question that must be answered before going on. The safe choice comes first in reading order. [content] is for a
 * short answer, such as a name; a longer form belongs on its own screen.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NtDialog(
    title: String, body: String?, confirm: String, dismiss: String, onConfirm: () -> Unit, onDismiss: () -> Unit,
    modifier: Modifier = Modifier, danger: Boolean = false, confirmEnabled: Boolean = true, content: (@Composable () -> Unit)? = null,
) {
    val colors = Neetechs.colors
    Dialog(onDismiss) {
        Column(
            modifier.widthIn(max = 420.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(colors.raised)
                .verticalScroll(rememberScrollState()).padding(NeetechsTokens.spaceXl.dp),
            verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp),
        ) {
            NtHeading(title)
            if (body != null) NtBody(body, secondary = true)
            content?.invoke()
            FlowRow(
                Modifier.fillMaxWidth().padding(top = NeetechsTokens.spaceMd.dp),
                horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp, Alignment.End), verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp),
            ) {
                NtButton(dismiss, onDismiss, Modifier.testTag("dialog-dismiss"))
                NtButton(confirm, onConfirm, Modifier.testTag("dialog-confirm"), confirmEnabled, accent = !danger, danger = danger)
            }
        }
    }
}

/** A short result of something the person just did. It is announced without moving focus; the caller removes it. */
@Composable
fun NtToast(text: String, modifier: Modifier = Modifier, tone: NtTone = NtTone.Neutral) {
    val colors = Neetechs.colors
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp + 2.dp)
    val (icon, ink) = when (tone) {
        NtTone.Neutral -> NtIcons.Info to colors.accentText
        NtTone.Success -> NtIcons.CheckCircle to colors.success
        NtTone.Warning -> NtIcons.Alert to colors.warning
        NtTone.Danger -> NtIcons.Alert to colors.danger
    }
    Row(
        modifier.widthIn(max = 480.dp).shadow(8.dp, shape).clip(shape).background(colors.raised).border(1.dp, colors.line, shape)
            .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
            .padding(horizontal = NeetechsTokens.spaceLg.dp, vertical = NeetechsTokens.spaceMd.dp),
        horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        NtIcon(icon, tint = ink)
        BasicText(text, Modifier.weight(1f, fill = false), style = TextStyle(color = colors.text, fontSize = 15.sp, lineHeight = 21.sp, fontWeight = FontWeight.Medium))
    }
}
