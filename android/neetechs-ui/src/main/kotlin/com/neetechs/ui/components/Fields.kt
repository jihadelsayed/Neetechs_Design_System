// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.neetechs.ui.R
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsScheme
import com.neetechs.ui.tokens.NeetechsTokens
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/** The look of [NtTextField] for a value that is chosen instead of typed. The whole box opens the choice. */
@Composable
private fun PickField(label: String, value: String?, icon: NtIcons, onOpen: () -> Unit, modifier: Modifier, hint: String?, error: String?, onClear: (() -> Unit)?) {
    val colors = Neetechs.colors
    val strings = LocalNtStrings.current
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val shape = RoundedCornerShape(NeetechsTokens.radiusPanel.dp)
    val shown = value ?: strings.notSet
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceXs.dp)) {
        BasicText(label, Modifier.clearAndSetSemantics { }, style = TextStyle(color = colors.textSecondary, fontSize = NeetechsTokens.fontBody.sp, fontWeight = FontWeight.Medium))
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp).clip(shape).background(if (pressed) colors.selected else colors.raised)
                .border(1.dp, if (error != null) colors.danger else colors.lineStrong, shape),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier.weight(1f).defaultMinSize(minHeight = NeetechsTokens.sizeTouchHit.dp)
                    .clickable(source, null, role = Role.DropdownList, onClick = onOpen).semantics(mergeDescendants = true) { contentDescription = "$label, $shown" }
                    .padding(start = NeetechsTokens.spaceMd.dp, end = if (onClear != null) 0.dp else NeetechsTokens.spaceMd.dp),
                horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp), verticalAlignment = Alignment.CenterVertically,
            ) {
                BasicText(shown, Modifier.weight(1f).padding(vertical = NeetechsTokens.spaceSm.dp).clearAndSetSemantics { },
                    style = TextStyle(color = if (value != null) colors.text else colors.textMuted, fontSize = 16.sp, lineHeight = 22.sp))
                if (onClear == null) NtIcon(icon, tint = colors.textMuted)
            }
            if (onClear != null) NtIconButton(NtIcons.Close, "${strings.clear} $label", onClear, tint = colors.textMuted)
        }
        if (error != null) NtCaption(error, color = colors.danger) else if (hint != null) NtCaption(hint)
    }
}

/** Picks one of [options]. [selected] is an index, or null while nothing is chosen. */
@Composable
fun NtSelectField(label: String, options: List<String>, selected: Int?, onSelect: (Int) -> Unit, modifier: Modifier = Modifier, hint: String? = null, error: String? = null) {
    var open by remember { mutableStateOf(false) }
    PickField(label, selected?.let(options::getOrNull), NtIcons.ChevronDown, { open = true }, modifier, hint, error, null)
    if (open) Dialog({ open = false }) {
        Column(Modifier.widthIn(max = 420.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(Neetechs.colors.raised).padding(top = NeetechsTokens.spaceXl.dp, bottom = NeetechsTokens.spaceMd.dp).testTag("select-options")) {
            NtHeading(label, Modifier.padding(start = NeetechsTokens.spaceLg.dp, end = NeetechsTokens.spaceLg.dp, bottom = NeetechsTokens.spaceSm.dp))
            LazyColumn(Modifier.weight(1f, fill = false), rememberLazyListState(((selected ?: 0) - 2).coerceAtLeast(0))) {
                itemsIndexed(options) { i, text -> NtChoiceRow(text, i == selected, { open = false; onSelect(i) }, Modifier.testTag("option-$i"), if (i == options.lastIndex) NtRowPosition.Last else NtRowPosition.Middle) }
            }
        }
    }
}

/** A calendar date as ISO text (`2027-01-31`), or "" for none. It opens the phone's own picker and is shown the way the phone's language writes dates. */
@Composable
fun NtDateField(label: String, value: String, onValueChange: (String) -> Unit, modifier: Modifier = Modifier, hint: String? = null, error: String? = null, required: Boolean = false) {
    val context = LocalContext.current
    val locale = LocalConfiguration.current.locales[0]
    val theme = pickerTheme()
    val date = remember(value) { runCatching { LocalDate.parse(value) }.getOrNull() }
    PickField(label, date?.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale).withDecimalStyle(java.time.format.DecimalStyle.of(locale))), NtIcons.Calendar, {
        val start = date ?: LocalDate.now()
        DatePickerDialog(context, theme, { _, y, m, d -> onValueChange(LocalDate.of(y, m + 1, d).toString()) }, start.year, start.monthValue - 1, start.dayOfMonth).show()
    }, modifier, hint, error, if (date != null && !required) ({ onValueChange("") }) else null)
}

/** A time of day as `HH:mm`. It follows the phone's 12- or 24-hour setting. */
@Composable
fun NtTimeField(label: String, value: String, onValueChange: (String) -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val locale = LocalConfiguration.current.locales[0]
    val theme = pickerTheme()
    val time = remember(value) { runCatching { LocalTime.parse(value) }.getOrNull() }
    val pattern = DateFormat.getBestDateTimePattern(locale, if (DateFormat.is24HourFormat(context)) "Hm" else "hma")
    PickField(label, time?.format(DateTimeFormatter.ofPattern(pattern, locale).withDecimalStyle(java.time.format.DecimalStyle.of(locale))), NtIcons.Clock, {
        val start = time ?: LocalTime.of(9, 0)
        TimePickerDialog(context, theme, { _, h, m -> onValueChange("%02d:%02d".format(java.util.Locale.ROOT, h, m)) }, start.hour, start.minute, DateFormat.is24HourFormat(context)).show()
    }, modifier, null, null, null)
}

@Composable
private fun pickerTheme(): Int = if (Neetechs.colors.scheme == NeetechsScheme.Light) R.style.NeetechsPickerLight else R.style.NeetechsPickerDark

/** Rows that hold a list's place while it loads. It breathes slowly; with reduced motion it stands still. */
@Composable
fun NtLoadingRows(count: Int, modifier: Modifier = Modifier) {
    val colors = Neetechs.colors
    val working = LocalNtStrings.current.working
    val alpha = pulse()
    Column(modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(colors.raised).clearAndSetSemantics { contentDescription = working }) {
        repeat(count) { i ->
            Row(Modifier.fillMaxWidth().height(64.dp).padding(horizontal = NeetechsTokens.spaceMd.dp).graphicsLayer { this.alpha = alpha() },
                horizontalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceMd.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(40.dp).background(colors.pressed, RoundedCornerShape(12.dp)))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.fillMaxWidth(if (i % 2 == 0) 0.55f else 0.4f).height(12.dp).background(colors.pressed, RoundedCornerShape(6.dp)))
                    Box(Modifier.fillMaxWidth(if (i % 2 == 0) 0.3f else 0.35f).height(10.dp).background(colors.pressed, RoundedCornerShape(5.dp)))
                }
            }
        }
    }
}

/** A square picture that opens something. Until [image] arrives its place is held, so the grid never moves. */
@Composable
fun NtImageTile(image: ImageBitmap?, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, failed: Boolean = false) {
    val colors = Neetechs.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val alpha = pulse()
    Box(
        modifier.aspectRatio(1f).clip(RoundedCornerShape(16.dp)).background(colors.raised)
            .clickable(source, null, role = Role.Button, onClick = onClick).semantics(mergeDescendants = true) { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        if (image != null) Image(image, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        else NtIcon(NtIcons.Image, Modifier.graphicsLayer { this.alpha = if (failed) 1f else alpha() }, tint = colors.textMuted, size = 28.dp)
        if (pressed) Box(Modifier.fillMaxSize().background(colors.pressed))
    }
}

@Composable
private fun pulse(): () -> Float {
    if (Neetechs.motion.reduced) return { 0.8f }
    val value = rememberInfiniteTransition(label = "loading").animateFloat(1f, 0.45f, infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "pulse")
    return { value.value }
}
