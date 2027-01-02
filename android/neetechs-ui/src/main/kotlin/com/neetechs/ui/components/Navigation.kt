// SPDX-License-Identifier: MIT
package com.neetechs.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.Neetechs
import com.neetechs.ui.tokens.NeetechsTokens

class NtDestination(val id: String, val label: String, val icon: NtIcons)

/**
 * The frame of an app with three to five destinations: a bottom bar on compact widths, a side rail from the medium
 * breakpoint. Switching destinations is instant, because it happens far too often to animate. Handles the safe areas.
 */
@Composable
fun NtNavigationScaffold(
    destinations: List<NtDestination>, selected: String, onSelect: (String) -> Unit, modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val colors = Neetechs.colors
    BoxWithConstraints(modifier.fillMaxSize().background(colors.inset)) {
        if (maxWidth < NeetechsTokens.breakpointMedium.dp) Column(Modifier.fillMaxSize()) {
            val top = WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal)
            Box(Modifier.weight(1f).fillMaxWidth().windowInsetsPadding(top)) { content() }
            Box(Modifier.fillMaxWidth().height(1.dp).background(colors.line))
            Row(
                Modifier.fillMaxWidth().background(colors.surface).windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal))
                    .defaultMinSize(minHeight = 64.dp).selectableGroup().padding(horizontal = NeetechsTokens.spaceXs.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) { destinations.forEach { NavItem(it, it.id == selected, { onSelect(it.id) }, Modifier.weight(1f)) } }
        } else Row(Modifier.fillMaxSize()) {
            Column(
                Modifier.fillMaxHeight().background(colors.surface)
                    .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical + WindowInsetsSides.Start))
                    .width(96.dp).verticalScroll(rememberScrollState()).selectableGroup().padding(vertical = NeetechsTokens.spaceMd.dp),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(NeetechsTokens.spaceSm.dp),
            ) {
                NtLogo(Modifier.padding(bottom = NeetechsTokens.spaceSm.dp), size = 48.dp)
                destinations.forEach { NavItem(it, it.id == selected, { onSelect(it.id) }, Modifier.fillMaxWidth()) }
            }
            Box(Modifier.fillMaxHeight().width(1.dp).background(colors.line))
            Box(Modifier.weight(1f).fillMaxHeight().windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical + WindowInsetsSides.End)),
                contentAlignment = Alignment.TopCenter) { Box(Modifier.width(720.dp).fillMaxHeight()) { content() } }
        }
    }
}

@Composable
private fun NavItem(d: NtDestination, selected: Boolean, onClick: () -> Unit, modifier: Modifier) {
    val colors = Neetechs.colors
    Column(
        modifier.defaultMinSize(minHeight = 56.dp).selectable(selected, interactionSource = null, indication = null, role = Role.Tab, onClick = onClick)
            .testTag("nav-${d.id}").padding(vertical = NeetechsTokens.spaceXs.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically),
    ) {
        Box(Modifier.size(width = 52.dp, height = 28.dp).clip(CircleShape).background(if (selected) colors.selected else Color.Transparent), contentAlignment = Alignment.Center) {
            NtIcon(d.icon, tint = if (selected) colors.accentText else colors.textMuted, size = 22.dp)
        }
        // Tab labels grow with the text size only as far as five of them still fit, as platform tab bars do.
        val fit = minOf(1f, 1.2f / androidx.compose.ui.platform.LocalDensity.current.fontScale)
        BasicText(d.label, maxLines = 1, overflow = TextOverflow.Ellipsis, style = TextStyle(
            color = if (selected) colors.text else colors.textMuted, fontSize = (12 * fit).sp, lineHeight = (16 * fit).sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium, textAlign = TextAlign.Center))
    }
}

/** A pushed screen's bar: back at the leading edge, a title, and its actions. */
@Composable
fun NtTopBar(title: String, onBack: () -> Unit, modifier: Modifier = Modifier, actions: @Composable () -> Unit = {}) {
    Row(modifier.fillMaxWidth().defaultMinSize(minHeight = 56.dp), verticalAlignment = Alignment.CenterVertically) {
        NtIconButton(NtIcons.Back, LocalNtStrings.current.back, onBack, Modifier.offset(x = (-NeetechsTokens.spaceMd).dp).testTag("nav-back"))
        BasicText(title, Modifier.weight(1f).offset(x = (-NeetechsTokens.spaceSm).dp).semantics { heading() }, maxLines = 2, overflow = TextOverflow.Ellipsis,
            style = TextStyle(color = Neetechs.colors.text, fontSize = NeetechsTokens.fontTitle.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold))
        actions()
    }
}
