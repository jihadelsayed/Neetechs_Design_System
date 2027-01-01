// SPDX-License-Identifier: MIT
package com.neetechs.ui.motion

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

enum class HoldPhase { Idle, Holding, Confirmed }

/**
 * Hold-to-confirm state. [onConfirm] runs only when the linear hold animation has run to the end; release,
 * leaving the control, focus loss and leaving composition all cancel it. Confirmation is never reported
 * for a tap, a keyboard Enter or an accessibility click: the host shows its own explicit confirmation there.
 */
@Stable
class HoldToConfirmState internal constructor(
    private val durationMs: Int,
    private val scope: CoroutineScope,
    private val onConfirm: () -> Unit,
    private val onCancel: () -> Unit,
) {
    private val fill = Animatable(0f)
    private var job: Job? = null
    var phase by mutableStateOf(HoldPhase.Idle)
        private set
    val progress: Float get() = fill.value

    fun begin() {
        if (phase == HoldPhase.Holding) return
        phase = HoldPhase.Holding
        job?.cancel()
        job = scope.launch {
            fill.snapTo(0f)
            fill.animateTo(1f, tween(durationMs.coerceIn(400, 5000), easing = LinearEasing))
            phase = HoldPhase.Confirmed
            onConfirm()
            phase = HoldPhase.Idle
            fill.snapTo(0f)
        }
    }

    fun cancel() {
        if (phase != HoldPhase.Holding) return
        job?.cancel()
        phase = HoldPhase.Idle
        scope.launch { fill.snapTo(0f) }   // snap back at once: the cancel is the fast phase
        onCancel()
    }
}

@Composable
fun rememberHoldToConfirmState(
    durationMs: Int = NeetechsMotionDefaults.holdMs,
    onConfirm: () -> Unit,
    onCancel: () -> Unit = {},
): HoldToConfirmState {
    val scope = rememberCoroutineScope()
    val confirm by rememberUpdatedLambda(onConfirm)
    val cancel by rememberUpdatedLambda(onCancel)
    return remember(durationMs, scope) { HoldToConfirmState(durationMs, scope, { confirm() }, { cancel() }) }
}

internal object NeetechsMotionDefaults {
    val holdMs: Int get() = com.neetechs.ui.tokens.NeetechsTokens.interactionHoldDurationMs
}

@Composable
private fun rememberUpdatedLambda(block: () -> Unit) = androidx.compose.runtime.rememberUpdatedState(block)
