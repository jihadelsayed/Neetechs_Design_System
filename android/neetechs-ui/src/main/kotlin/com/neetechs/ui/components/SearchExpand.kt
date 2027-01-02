// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

/**
 * A search button that opens into a field and takes focus. Escape clears the text first, then collapses;
 * focus leaving an empty field collapses it. The field is not composed (so not focusable or announced) while collapsed.
 */
@Composable
fun NtSearchExpand(
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    query: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Search",
) {
    val colors = Neetechs.colors
    val motion = Neetechs.motion
    val focus = remember { FocusRequester() }
    // Focus loss collapses only after the field has really had focus (the first callback reports "not focused").
    var hadFocus by remember { mutableStateOf(false) }
    LaunchedEffect(expanded) { if (expanded) focus.requestFocus() else hadFocus = false }
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        NtButton(text = label, onClick = { onExpandedChange(!expanded) }, modifier = Modifier.semantics { contentDescription = label })
        AnimatedVisibility(
            visible = expanded,
            enter = if (motion.reduced) expandHorizontally(tween(0)) else expandHorizontally(tween(motion.workspaceMs)) + fadeIn(tween(motion.closeMs)),
            exit = if (motion.reduced) shrinkHorizontally(tween(0)) else shrinkHorizontally(tween(motion.workspaceMs)) + fadeOut(tween(motion.closeMs)),
        ) {
            BasicTextField(
                value = query,
                onValueChange = onQueryChange,
                singleLine = true,
                textStyle = TextStyle(color = colors.text, fontSize = NeetechsTokens.fontBody.sp),
                cursorBrush = SolidColor(colors.accent),
                modifier = Modifier
                    .padding(start = NeetechsTokens.spaceSm.dp)
                    .width(200.dp)
                    .defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp)
                    .background(colors.inset, shape)
                    .border(1.dp, colors.line, shape)
                    .padding(horizontal = NeetechsTokens.spaceMd.dp, vertical = NeetechsTokens.spaceSm.dp)
                    .focusRequester(focus)
                    .semantics { contentDescription = label }
                    .onFocusChanged {
                        if (it.isFocused) hadFocus = true
                        else if (hadFocus && expanded && query.isEmpty()) { hadFocus = false; onExpandedChange(false) }
                    }
                    .onPreviewKeyEvent { e ->
                        if (e.key == Key.Escape && e.type == KeyEventType.KeyUp) {
                            if (query.isNotEmpty()) onQueryChange("") else onExpandedChange(false)
                            true
                        } else e.key == Key.Escape
                    },
            )
        }
    }
}
