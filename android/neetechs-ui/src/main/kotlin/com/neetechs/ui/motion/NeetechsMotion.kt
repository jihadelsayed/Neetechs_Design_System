// SPDX-License-Identifier: MIT
package com.neetechs.ui.motion

import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Immutable
import com.neetechs.ui.tokens.NeetechsTokens

/** The web `--nt-ease-out-strong` curve. */
val EaseOutStrong = CubicBezierEasing(0.23f, 1f, 0.32f, 1f)

/**
 * Motion vocabulary shared with the web, QML and Python libraries (values come from the generated tokens).
 * When [reduced], scales are 1, transitions are instant and bounces are removed; [holdMs] stays a real
 * clock so the time left on a hold is never misrepresented.
 */
@Immutable
class NeetechsMotion(val reduced: Boolean, profileScale: Double = 1.0) {
    val pressScale: Float = if (reduced) 1f else NeetechsTokens.interactionPressScale.toFloat()
    val squashStretch: Float = if (reduced) 1f else NeetechsTokens.interactionSquashStretch.toFloat()
    val squashFlatten: Float = if (reduced) 1f else NeetechsTokens.interactionSquashFlatten.toFloat()
    val pressMs: Int = if (reduced) 0 else Math.round(NeetechsTokens.motionPressMs * profileScale).toInt()
    val closeMs: Int = if (reduced) 0 else Math.round(NeetechsTokens.motionCloseMs * profileScale).toInt()
    val workspaceMs: Int = if (reduced) 0 else Math.round(NeetechsTokens.motionWorkspaceMs * profileScale).toInt()
    val holdMs: Int = NeetechsTokens.interactionHoldDurationMs

    /** Press and release feedback: fast ease-out, or instant. */
    fun <T> feedback(): AnimationSpec<T> = if (reduced) snap() else tween(pressMs, easing = EaseOutStrong)

    /** Layout and reveal changes: the same curve over the workspace duration, or instant. */
    fun <T> reveal(): AnimationSpec<T> = if (reduced) snap() else tween(workspaceMs, easing = EaseOutStrong)

    /** Fades such as skeleton handoff. */
    fun <T> fade(): AnimationSpec<T> = if (reduced) snap() else tween(closeMs, easing = EaseOutStrong)

    /** A small, settle-quickly spring for selection pills and pops; never bouncy in reduced motion. */
    fun <T> settle(): AnimationSpec<T> =
        if (reduced) snap() else spring(dampingRatio = Spring.DampingRatioLowBouncy, stiffness = Spring.StiffnessMediumLow)
}
