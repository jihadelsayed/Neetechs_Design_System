// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

/**
 * Labelled text field. The label stays visible above the field (it is also the accessibility label), a focused field
 * shows the focus colour, and [error] replaces the hint. A [secret] field is masked and offers Show/Hide; it also turns
 * off auto-correct. Values are Compose strings, so callers must not treat them as wipeable.
 */
@Composable
fun NtTextField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    secret: Boolean = false,
    singleLine: Boolean = true,
    keyboardType: KeyboardType = KeyboardType.Text,
    hint: String? = null,
    error: String? = null,
    /** Applied to the editable field itself (not the labelled container), for example a test tag. */
    fieldModifier: Modifier = Modifier,
    /** One extra icon action inside the field, for example "generate". */
    trailing: (@Composable () -> Unit)? = null,
) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    var shown by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    val border = when { error != null -> colors.danger; focused -> colors.focus; else -> colors.lineStrong }
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceXs.dp)) {
        BasicText(label, Modifier.clearAndSetSemantics { }, style = TextStyle(color = colors.textSecondary, fontSize = NeetechsTokens.fontBody.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Medium))
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp)
                .background(colors.raised, shape).border(if (focused) 2.dp else 1.dp, border, shape)
                .padding(start = NeetechsTokens.spaceMd.dp, end = if (secret || trailing != null) 0.dp else NeetechsTokens.spaceMd.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp),
        ) {
            BasicTextField(
                value = value, onValueChange = onValueChange, singleLine = singleLine, interactionSource = source,
                visualTransformation = if (secret && !shown) PasswordVisualTransformation() else VisualTransformation.None,
                keyboardOptions = KeyboardOptions(
                    keyboardType = if (secret) KeyboardType.Password else keyboardType,
                    autoCorrectEnabled = !secret && keyboardType == KeyboardType.Text,
                ),
                textStyle = TextStyle(color = colors.text, fontSize = 16.sp, lineHeight = 22.sp),
                cursorBrush = SolidColor(colors.accent),
                // The editable area itself is a full-height touch target, not just the line of text inside the box.
                modifier = fieldModifier.weight(1f).defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp).semantics { contentDescription = label },
                decorationBox = { inner -> Box(Modifier.padding(vertical = NeetechsTokens.spaceSm.dp), contentAlignment = Alignment.CenterStart) { inner() } },
            )
            if (secret) NtIconButton(if (shown) com.neetechs.ui.icons.NtIcons.EyeOff else com.neetechs.ui.icons.NtIcons.Eye,
                if (shown) LocalNtStrings.current.hide else LocalNtStrings.current.show, { shown = !shown }, tint = colors.textMuted)
            trailing?.invoke()
        }
        val note = error ?: hint
        if (note != null) BasicText(note, style = TextStyle(color = if (error != null) colors.danger else colors.textMuted, fontSize = NeetechsTokens.fontCaption.sp))
    }
}
