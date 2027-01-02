// SPDX-License-Identifier: MIT
package com.neetechs.ui

import com.neetechs.ui.tokens.NeetechsScheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasProgressBarRangeInfo
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.unit.dp
import com.neetechs.ui.components.*
import com.neetechs.ui.icons.NtIcons
import com.neetechs.ui.theme.NeetechsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StructureTest {
    @get:Rule val rule = createComposeRule()

    @Test fun everyGeneratedIconStaysInsideItsGrid() {
        NtIcons.entries.forEach {
            val b = PathParser().parsePathString(it.pathData).toPath().getBounds()
            assertTrue("$it $b", !b.isEmpty && b.left >= 0f && b.top >= 0f && b.right <= 24f && b.bottom <= 24f)
        }
    }

    @Test fun destinationsAreTabsAndReportTheSelection() {
        var chosen by mutableStateOf("home")
        rule.setContent { NeetechsTheme { NtNavigationScaffold(listOf(NtDestination("home", "Home", NtIcons.Home), NtDestination("more", "More", NtIcons.Settings)), chosen, { chosen = it }) { NtBody(chosen) } } }
        rule.onNodeWithTag("nav-home").assertIsSelected()
        rule.onNodeWithTag("nav-more").performClick()
        rule.onNodeWithTag("nav-more").assertIsSelected()
    }

    @Test fun aMenuOpensFromItsButtonRunsTheItemAndCloses() {
        var ran = 0
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtMenuButton(listOf(NtMenuItem("Delete", NtIcons.Trash, danger = true) { ran++ })) } }
        rule.onNodeWithContentDescription("More options").performClick()
        rule.onNodeWithText("Delete").performClick()
        rule.waitForIdle()
        assertEquals(1, ran)
        rule.onNodeWithText("Delete").assertDoesNotExist()
    }

    @Test fun aSliderCanBeSetWithoutDragging() {
        rule.setContent { NeetechsTheme { var v by remember { mutableIntStateOf(20) }; NtSlider(v, { v = it }, 8..64, "Length") } }
        rule.onNodeWithContentDescription("Length").performSemanticsAction(SemanticsActions.SetProgress) { it(200f) }
        rule.onNodeWithContentDescription("Length").assert(hasProgressBarRangeInfo(ProgressBarRangeInfo(64f, 8f..64f, 55)))
    }

    @Test fun libraryWordsCanBeTranslated() {
        rule.setContent { NeetechsTheme(strings = NtStrings(back = "Tillbaka")) { NtTopBar("Detalj", {}) } }
        rule.onNodeWithContentDescription("Tillbaka").assertExists()
    }

    @Test fun aWholeSegmentCanBeTappedNotOnlyItsText() {
        var chosen by mutableIntStateOf(0)
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtSegmentedControl(listOf("A", "B"), chosen, { chosen = it }) } }
        val size = rule.onNodeWithText("B").fetchSemanticsNode().size
        val min = with(rule.density) { 44.dp.roundToPx() }
        assertTrue("$size", size.width >= min && size.height >= min)
        rule.onNodeWithText("B").performClick()
        rule.onNodeWithText("B").assertIsSelected()
    }

    @Test fun anIdleActionShowsNoProgress() {
        var busy by mutableStateOf(true)
        rule.setContent { NeetechsTheme { NtActionButton("Save", busy, {}) } }
        rule.onNodeWithContentDescription("Progress", useUnmergedTree = true).assertExists()
        busy = false
        rule.onNodeWithContentDescription("Progress", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test fun aSwitchRowIsOneNamedSwitch() {
        var on by mutableStateOf(false)
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtSwitchRow("Numbers", on, { on = it }) } }
        rule.onNodeWithText("Numbers").assertIsOff().performClick()
        rule.onNodeWithText("Numbers").assertIsOn()
    }

    @Test fun segmentsThatDoNotFitSideBySideAreStackedInsteadOfBroken() {
        var scale by mutableStateOf(1f)
        rule.setContent {
            val base = androidx.compose.ui.platform.LocalDensity.current
            androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides androidx.compose.ui.unit.Density(base.density, scale)) {
                NeetechsTheme(reducedMotion = true) { NtSegmentedControl(listOf("Neetechs", "This telephone"), 0, {}, fill = true) }
            }
        }
        fun top(t: String) = rule.onNodeWithText(t).fetchSemanticsNode().boundsInRoot.top
        assertEquals(top("Neetechs"), top("This telephone"), 0.5f)
        scale = 2f; rule.waitForIdle()
        org.junit.Assert.assertTrue("${top("This telephone")} below ${top("Neetechs")}", top("This telephone") > top("Neetechs") + 40)
        rule.onNodeWithText("This telephone").assertIsDisplayed()
    }

    @Test
    fun aCodeKeepsItsGroupsWholeWhenTextIsLarge() {
        val groups = listOf("a1b2", "c3d4", "e5f6", "0718")
        var scale by mutableStateOf(1f)
        rule.setContent { NeetechsTheme(NeetechsScheme.Light, false) {
            CompositionLocalProvider(LocalDensity provides Density(1f, scale)) { Box(Modifier.width(320.dp)) { NtCode(groups) } }
        } }
        rule.onNodeWithText("a1b2  c3d4  e5f6  0718").assertIsDisplayed()
        scale = 2f; rule.waitForIdle()
        rule.onNodeWithText("a1b2  c3d4\ne5f6  0718").assertIsDisplayed()
    }

    @Test
    fun digitsAreReadOneByOneAndStayInOrder() {
        var scale by mutableStateOf(1f)
        rule.setContent { NeetechsTheme(NeetechsScheme.Light, false) {
            CompositionLocalProvider(LocalDensity provides Density(1f, scale), androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Rtl) { Box(Modifier.width(180.dp)) { NtDigits("012345") } }
        } }
        fun height() = rule.onNodeWithContentDescription("0 1 2 3 4 5").assertIsDisplayed().fetchSemanticsNode().size.height
        val one = height()
        scale = 2f; rule.waitForIdle()   // two lines rather than a cut or shrunken number
        org.junit.Assert.assertTrue("$one, then ${height()}", height() > 1.8 * one)
    }

    @Test
    fun theScanFrameLeavesItsWindowInsideThePicture() {
        for ((w, h) in listOf(360f to 640f, 320f to 300f, 900f to 400f)) {
            val r = scanWindow(androidx.compose.ui.geometry.Size(w, h), 280f)
            org.junit.Assert.assertEquals(r.width, r.height, 0.01f)
            org.junit.Assert.assertTrue("$w x $h: $r", r.left >= 24f && r.top >= 24f && r.right <= w - 24f && r.bottom <= h - 24f && r.width <= 280f)
        }
    }
}
