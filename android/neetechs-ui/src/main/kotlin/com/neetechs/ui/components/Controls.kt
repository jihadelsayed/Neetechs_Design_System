// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.motion.HoldPhase
import com.neetechs.ui.motion.rememberHoldToConfirmState
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

private val MinTouch: Dp = NeetechsTokens.sizeTouchHit.dp

@Composable
private fun label(text: String, color: androidx.compose.ui.graphics.Color) =
    BasicText(text, style = labelStyle.copy(color = color))

private val labelStyle = TextStyle(fontSize = NeetechsTokens.fontSubtitle.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold, textAlign = androidx.compose.ui.text.style.TextAlign.Center)

/** Compact button. [tapFeedback] opts in to a 0.97 press dip (instant and unscaled with reduced motion). */
@Composable
fun NtButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    accent: Boolean = false,
    tapFeedback: Boolean = false,
    danger: Boolean = false,
    icon: com.neetechs.ui.icons.NtIcons? = null,
    /** No fill until pressed, for a secondary link such as "See all" beside a heading. */
    plain: Boolean = false,
) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (tapFeedback && pressed) motion.pressScale else 1f, motion.feedback(), label = "press")
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    Box(
        modifier
            .defaultMinSize(minWidth = MinTouch, minHeight = MinTouch)
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .clip(shape)
            // The main action is solid; every other button is a quiet tonal fill, so only one thing on a screen asks for attention.
            .background(when {
                accent -> if (pressed) colors.accentPressed else colors.accent
                danger -> colors.danger.copy(alpha = if (pressed) 0.2f else NtTint)
                plain -> if (pressed) colors.hover else Color.Transparent
                else -> if (pressed) colors.pressed else colors.hover
            })
            .clickable(interactionSource = source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = if (plain) NeetechsTokens.spaceMd.dp else NeetechsTokens.spaceLg.dp),
        contentAlignment = Alignment.Center,
    ) {
        val ink = if (!enabled) colors.textDisabled else if (accent) colors.onAccent else if (danger) colors.danger else if (plain) colors.accentText else colors.text
        androidx.compose.foundation.layout.Row(
            horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(NeetechsTokens.spaceSm.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            if (icon != null) NtIcon(icon, tint = ink, size = 18.dp)
            label(text, ink)
        }
    }
}

/** Switch. With [squash] the thumb stretches while pressed and settles on release. State shows by position and fill. */
@Composable
fun NtSwitch(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    squash: Boolean = false,
) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val stretched = squash && pressed
    val thumbW by animateDpAsState(if (stretched) (18 * motion.squashStretch).dp else 18.dp, motion.feedback(), label = "w")
    val thumbH by animateDpAsState(if (stretched) (18 * motion.squashFlatten).dp else 18.dp, motion.feedback(), label = "h")
    val trackW = 40.dp
    val x by animateDpAsState(if (checked) trackW - thumbW - 3.dp else 3.dp, motion.feedback(), label = "x")
    Row(
        modifier
            .defaultMinSize(minHeight = MinTouch)
            .toggleable(value = checked, interactionSource = source, indication = null, role = Role.Switch, onValueChange = onCheckedChange),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        SwitchTrack(checked, x, thumbW, thumbH)
        Box(Modifier.width(NeetechsTokens.spaceMd.dp))
        label(label, colors.text)
    }
}

@Composable
internal fun SwitchTrack(checked: Boolean, x: Dp, thumbW: Dp = 18.dp, thumbH: Dp = 18.dp) {
    val colors = Neetechs.colors
        Box(
            Modifier.size(40.dp, 24.dp).clip(CircleShape)
                .background(if (checked) colors.accent else colors.inset)
                .border(1.dp, if (checked) colors.accent else colors.lineStrong, CircleShape),
        ) {
            Box(
                Modifier.offset(x = x).align(Alignment.CenterStart).size(thumbW, thumbH).clip(CircleShape)
                    .background(if (checked) colors.onAccent else colors.textSecondary),
            )
        }
}

/**
 * Hold to confirm. [onConfirm] fires only after the full hold. A tap, Enter or an accessibility click calls
 * [onAlternate] instead (show an explicit confirmation); this never replaces authentication or authorization.
 * Release, sliding off the control and losing focus cancel.
 */
@Composable
fun NtHoldButton(
    text: String,
    onConfirm: () -> Unit,
    onAlternate: () -> Unit,
    modifier: Modifier = Modifier,
    onCancel: () -> Unit = {},
    durationMs: Int = Neetechs.motion.holdMs,
) {
    val colors = Neetechs.colors
    val state = rememberHoldToConfirmState(durationMs, onConfirm, onCancel)
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    Box(
        modifier
            .defaultMinSize(minWidth = MinTouch, minHeight = MinTouch)
            .clip(shape)
            .background(colors.raised)
            .border(1.dp, colors.danger, shape)
            .drawBehind {
                if (state.progress > 0f) {
                    val w = size.width * state.progress
                    val rtl = layoutDirection == androidx.compose.ui.unit.LayoutDirection.Rtl
                    drawRect(colors.danger.copy(alpha = 0.3f), topLeft = Offset(if (rtl) size.width - w else 0f, 0f), size = Size(w, size.height))
                }
            }
            .semantics(mergeDescendants = true) {
                role = Role.Button
                stateDescription = if (state.phase == HoldPhase.Holding) "Holding" else ""
                onClick(label = "Confirm") { onAlternate(); true }
                customActions = listOf(CustomAccessibilityAction("Confirm") { onAlternate(); true })
            }
            .onKeyEvent { e ->
                when {
                    e.key == Key.Enter || e.key == Key.NumPadEnter -> { if (e.type == KeyEventType.KeyDown) onAlternate(); true }
                    e.key == Key.Spacebar -> { if (e.type == KeyEventType.KeyDown) state.begin() else if (e.type == KeyEventType.KeyUp) state.cancel(); true }
                    else -> false
                }
            }
            .pointerInput(state) {
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false)
                    state.begin()
                    while (true) {
                        val event = awaitPointerEvent(PointerEventPass.Main)
                        val change = event.changes.first()
                        val outside = change.position.x < 0f || change.position.y < 0f ||
                            change.position.x > size.width || change.position.y > size.height
                        if (!change.pressed || outside) break
                    }
                    state.cancel()
                }
            }
            .padding(horizontal = NeetechsTokens.spaceMd.dp),
        contentAlignment = Alignment.Center,
    ) {
        label(text, colors.danger)
    }
}

enum class NtOutcome { Success, Error, Cancelled }

/**
 * A button for work that takes a while. While [busy] every activation is refused without disabling the
 * button. [progress] is 0..1 or null for unknown. [outcome] must come from the operation's real result.
 */
@Composable
fun NtActionButton(
    text: String,
    busy: Boolean,
    onActivate: () -> Unit,
    modifier: Modifier = Modifier,
    progress: Float? = null,
    outcome: NtOutcome? = null,
    /** The one main action of a screen: filled with the accent. */
    primary: Boolean = false,
) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    val target = when {
        outcome != null -> 1f
        busy -> progress?.coerceIn(0f, 1f) ?: 0.35f
        else -> 0f
    }
    val shown by animateFloatAsState(target, motion.reveal(), label = "bar")
    val barColor = when (outcome) {
        NtOutcome.Success -> colors.success
        NtOutcome.Error -> colors.danger
        NtOutcome.Cancelled -> colors.warning
        null -> if (primary) colors.onAccent else colors.accent
    }
    val strings = LocalNtStrings.current
    val description = when {
        busy -> strings.working
        outcome == NtOutcome.Success -> strings.done
        outcome == NtOutcome.Error -> strings.failed
        outcome == NtOutcome.Cancelled -> strings.cancelled
        else -> ""
    }
    Box(
        modifier
            .defaultMinSize(minWidth = MinTouch, minHeight = MinTouch)
            .clip(shape)
            .background(if (primary) colors.accent else colors.raised)
            .border(1.dp, if (primary) colors.accent else colors.line, shape)
            .clickable(role = Role.Button) { if (!busy) onActivate() }
            .semantics { stateDescription = description }
            .padding(horizontal = NeetechsTokens.spaceMd.dp),
        contentAlignment = Alignment.Center,
    ) {
        // Gone the moment work stops: an idle button must never look busy.
        if (busy || outcome != null) Box(
            Modifier.align(Alignment.BottomStart).fillMaxWidth(shown).height(3.dp)
                .background(barColor).semantics { contentDescription = strings.progress },
        )
        label(text, if (primary) colors.onAccent else colors.text)
    }
}

/** Favourite heart. Pass the saved state as [checked]: change it only after the save succeeds. */
@Composable
fun NtFavoriteButton(checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: Modifier = Modifier, label: String = "Favourite") {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val scale = remember { Animatable(1f) }
    var first by remember { mutableStateOf(true) }
    LaunchedEffect(checked) {
        if (first) { first = false; return@LaunchedEffect }
        if (checked && !motion.reduced) {
            scale.animateTo(motion.squashStretch, motion.feedback())
            scale.animateTo(1f, motion.settle())
        } else scale.snapTo(1f)
    }
    val tint = if (checked) colors.danger else colors.textSecondary
    Box(
        modifier.size(MinTouch)
            .toggleable(value = checked, role = Role.Checkbox, onValueChange = onCheckedChange)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.size(NeetechsTokens.sizeIcon.dp).graphicsLayer { scaleX = scale.value; scaleY = scale.value }) {
            val w = size.width; val h = size.height
            val path = Path().apply {
                moveTo(w / 2, h * 0.9f)
                cubicTo(-w * 0.1f, h * 0.5f, w * 0.1f, h * 0.05f, w / 2, h * 0.3f)
                cubicTo(w * 0.9f, h * 0.05f, w * 1.1f, h * 0.5f, w / 2, h * 0.9f)
                close()
            }
            if (checked) drawPath(path, tint, style = Fill)
            drawPath(path, tint, style = Stroke(width = 1.6.dp.toPx()))
        }
    }
}

/**
 * Shows [skeleton] until [loaded], then cross-fades to [content]. Both share one cell so the size never
 * changes; the skeleton is removed from accessibility and composition once gone. Set [loaded] only when
 * the data has really arrived.
 */
@Composable
fun NtSkeletonHandoff(loaded: Boolean, skeleton: @Composable () -> Unit, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val motion = Neetechs.motion
    val alpha by animateFloatAsState(if (loaded) 1f else 0f, motion.fade(), label = "handoff")
    Box(modifier) {
        Box(if (loaded) Modifier else Modifier.clearAndSetSemantics { }, propagateMinConstraints = true) {
            Box(Modifier.graphicsLayer { this.alpha = alpha }) { if (alpha > 0f || loaded) content() }
        }
        if (alpha < 1f) Box(Modifier.graphicsLayer { this.alpha = 1f - alpha }.clearAndSetSemantics { }) { skeleton() }
    }
}

/**
 * Segmented control whose selection pill glides between options. Reduced motion jumps instantly.
 * With [fill], options that no longer fit side by side in one line (large text, long words) are stacked instead of broken.
 */
@Composable
fun NtSegmentedControl(options: List<String>, selected: Int, onSelect: (Int) -> Unit, modifier: Modifier = Modifier, fill: Boolean = false) {
    if (!fill) return Segments(options, selected, onSelect, modifier, fill = false, stacked = false)
    val measurer = androidx.compose.ui.text.rememberTextMeasurer()
    val density = LocalDensity.current
    val widest = remember(options, density, measurer) { options.maxOfOrNull { measurer.measure(it, labelStyle, maxLines = 1, softWrap = false, density = density).size.width } ?: 0 }
    androidx.compose.foundation.layout.BoxWithConstraints(modifier) {
        val room = with(density) { (maxWidth - 4.dp) / options.size.coerceAtLeast(1) - NeetechsTokens.spaceMd.dp * 2 }
        Segments(options, selected, onSelect, Modifier.fillMaxWidth(), fill = true, stacked = with(density) { widest.toDp() } > room)
    }
}

@Composable
private fun Segments(options: List<String>, selected: Int, onSelect: (Int) -> Unit, modifier: Modifier, fill: Boolean, stacked: Boolean) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val density = LocalDensity.current
    val places = remember(options.size, stacked) { androidx.compose.runtime.mutableStateListOf(*Array(options.size) { androidx.compose.ui.unit.IntRect.Zero }) }
    val at = places.getOrElse(selected) { androidx.compose.ui.unit.IntRect.Zero }
    val x by animateDpAsState(with(density) { at.left.toDp() }, motion.settle(), label = "pillX")
    val y by animateDpAsState(with(density) { at.top.toDp() }, motion.settle(), label = "pillY")
    val w by animateDpAsState(with(density) { at.width.toDp() }, motion.settle(), label = "pillW")
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    val segments: @Composable (Modifier) -> Unit = { each ->
        options.forEachIndexed { i, text ->
            Box(
                each.onGloballyPositioned { places[i] = androidx.compose.ui.unit.IntRect(androidx.compose.ui.unit.IntOffset(it.positionInParent().x.toInt(), it.positionInParent().y.toInt()), it.size) }
                    .selectable(selected = i == selected, role = Role.RadioButton, onClick = { onSelect(i) })
                    // Inside the target, so the whole segment can be tapped and not only its text.
                    .defaultMinSize(minWidth = MinTouch, minHeight = MinTouch).padding(horizontal = NeetechsTokens.spaceMd.dp),
                contentAlignment = Alignment.Center,
            ) { label(text, if (i == selected) colors.accentText else colors.textSecondary) }
        }
    }
    Box(modifier.clip(shape).background(colors.inset).border(1.dp, colors.line, shape).padding(2.dp)) {
        // Positions are measured from the left, so the pill starts there in right-to-left layouts too.
        Box(Modifier.align(androidx.compose.ui.AbsoluteAlignment.TopLeft).absoluteOffset(x, y).width(w).height(with(density) { at.height.toDp() }).clip(shape).background(colors.raised).border(1.dp, colors.lineStrong, shape))
        if (stacked) androidx.compose.foundation.layout.Column(Modifier.selectableGroup()) { segments(Modifier.fillMaxWidth()) }
        else Row(Modifier.selectableGroup()) { segments(if (fill) Modifier.weight(1f) else Modifier) }
    }
}
