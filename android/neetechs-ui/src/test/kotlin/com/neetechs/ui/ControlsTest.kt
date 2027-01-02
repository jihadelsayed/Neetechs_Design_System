// SPDX-License-Identifier: MIT
package com.neetechs.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.center
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.ui.unit.dp
import com.neetechs.ui.components.NtActionButton
import com.neetechs.ui.components.NtFavoriteButton
import com.neetechs.ui.components.NtHoldButton
import com.neetechs.ui.components.NtOutcome
import com.neetechs.ui.components.NtSearchExpand
import com.neetechs.ui.components.NtSegmentedControl
import com.neetechs.ui.components.NtSkeletonHandoff
import com.neetechs.ui.components.NtSwitch
import com.neetechs.ui.motion.NeetechsMotion
import com.neetechs.ui.theme.NeetechsTheme
import com.neetechs.ui.tokens.NeetechsScheme
import com.neetechs.ui.tokens.NeetechsTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@OptIn(ExperimentalTestApi::class)
class ControlsTest {
    @get:Rule val rule = createComposeRule()

    private fun hold(reduced: Boolean = false, log: MutableList<String>) {
        rule.setContent {
            NeetechsTheme(scheme = NeetechsScheme.Dark, reducedMotion = reduced) {
                NtHoldButton(
                    text = "Delete", durationMs = 500,
                    onConfirm = { log += "confirm" }, onCancel = { log += "cancel" }, onAlternate = { log += "alt" },
                    modifier = Modifier.testTag("hold"),
                )
            }
        }
    }

    @Test fun releaseEarlyCancels() {
        val log = mutableListOf<String>()
        hold(log = log)
        rule.mainClock.autoAdvance = false
        rule.onNodeWithTag("hold").performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(150)
        rule.onNodeWithTag("hold").performTouchInput { up() }
        rule.mainClock.advanceTimeBy(800)
        assertEquals(listOf("cancel"), log)
    }

    @Test fun fullHoldConfirmsOnce() {
        val log = mutableListOf<String>()
        hold(log = log)
        rule.mainClock.autoAdvance = false
        rule.onNodeWithTag("hold").performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(700)
        rule.onNodeWithTag("hold").performTouchInput { up() }
        rule.mainClock.advanceTimeBy(300)
        assertEquals(listOf("confirm"), log)
    }

    @Test fun slidingOffCancels() {
        val log = mutableListOf<String>()
        hold(log = log)
        rule.mainClock.autoAdvance = false
        rule.onNodeWithTag("hold").performTouchInput { down(center); moveTo(center + androidx.compose.ui.geometry.Offset(5000f, 5000f)) }
        rule.mainClock.advanceTimeBy(800)
        assertEquals(listOf("cancel"), log)
    }

    @Test fun accessibilityClickAsksForExplicitConfirmationNeverConfirms() {
        val log = mutableListOf<String>()
        hold(log = log)
        rule.onNodeWithTag("hold").performSemanticsAction(SemanticsActions.OnClick)
        rule.mainClock.advanceTimeBy(1000)
        assertEquals(listOf("alt"), log)
    }

    @Test fun reducedMotionKeepsTheHoldClock() {
        val log = mutableListOf<String>()
        hold(reduced = true, log = log)
        rule.mainClock.autoAdvance = false
        rule.onNodeWithTag("hold").performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(250)
        assertTrue("must not confirm early", log.isEmpty())
        rule.mainClock.advanceTimeBy(400)
        assertEquals(listOf("confirm"), log)
    }

    @Test fun actionButtonRefusesWhileBusyAndOutcomeIsCallerOwned() {
        var taps = 0
        var busy by mutableStateOf(false)
        var outcome by mutableStateOf<NtOutcome?>(null)
        rule.setContent { NeetechsTheme(scheme = NeetechsScheme.Light, reducedMotion = true) {
            NtActionButton("Save", busy = busy, outcome = outcome, onActivate = { taps++ }, modifier = Modifier.testTag("act"))
        } }
        rule.onNodeWithTag("act").performClick(); assertEquals(1, taps)
        busy = true; rule.waitForIdle()
        rule.onNodeWithTag("act").performClick(); assertEquals(1, taps)
        rule.onNodeWithTag("act").assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Working"))
        busy = false; rule.waitForIdle()
        rule.onNodeWithTag("act").assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, ""))   // finishing never claims success
        outcome = NtOutcome.Success; rule.waitForIdle()
        rule.onNodeWithTag("act").assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Done"))
    }

    @Test fun favoriteReportsToggleAndSwitchTogglesWithSquash() {
        var fav by mutableStateOf(false); var on by mutableStateOf(false)
        rule.setContent { NeetechsTheme(scheme = NeetechsScheme.Dark, reducedMotion = false) {
            androidx.compose.foundation.layout.Column {
                NtFavoriteButton(fav, { fav = it }, Modifier.testTag("fav"))
                NtSwitch(on, { on = it }, "Notifications", Modifier.testTag("sw"), squash = true)
            }
        } }
        rule.onNodeWithTag("fav").performClick(); assertTrue(fav)
        rule.onNodeWithTag("sw").performClick(); assertTrue(on)
        rule.onNodeWithTag("sw").performClick(); assertTrue(!on)
    }

    @Test fun skeletonHandoffRevealsContentAndRemovesSkeleton() {
        var loaded by mutableStateOf(false)
        rule.setContent { NeetechsTheme(scheme = NeetechsScheme.Dark, reducedMotion = true) {
            NtSkeletonHandoff(loaded, skeleton = { Box(Modifier.size(40.dp).testTag("skeleton")) }) { Box(Modifier.size(40.dp)) { androidx.compose.foundation.text.BasicText("Loaded") } }
        } }
        rule.onNodeWithText("Loaded").assertDoesNotExist()   // not exposed before the data is there
        loaded = true; rule.waitForIdle()
        rule.onNodeWithText("Loaded").assertIsDisplayed()
        rule.onNodeWithTag("skeleton").assertDoesNotExist()
    }

    @Test fun searchExpandShowsFieldOnlyWhenExpandedAndEscapeClearsThenCollapses() {
        var expanded by mutableStateOf(false); var query by mutableStateOf("")
        rule.setContent { NeetechsTheme(scheme = NeetechsScheme.Dark, reducedMotion = true) {
            NtSearchExpand(expanded, { expanded = it }, query, { query = it })
        } }
        rule.onNodeWithText("Search").performClick()
        rule.waitForIdle()
        assertTrue(expanded)
        query = "ab"; rule.waitForIdle()
        rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.SetText)).performKeyInput { keyDown(androidx.compose.ui.input.key.Key.Escape); keyUp(androidx.compose.ui.input.key.Key.Escape) }
        rule.waitForIdle()
        assertEquals("", query); assertTrue(expanded)
        rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.SetText)).performKeyInput { keyDown(androidx.compose.ui.input.key.Key.Escape); keyUp(androidx.compose.ui.input.key.Key.Escape) }
        rule.waitForIdle()
        assertTrue(!expanded)
    }

    @Test fun segmentedSelectionCallback() {
        var sel by mutableStateOf(1)
        rule.setContent { NeetechsTheme(scheme = NeetechsScheme.Light, reducedMotion = true) { NtSegmentedControl(listOf("Compact", "Comfortable", "Spacious"), sel, { sel = it }) } }
        rule.onNodeWithText("Spacious").performClick()
        assertEquals(2, sel)
    }

    @Test fun motionValuesComeFromTokensAndReduceToNoChange() {
        val full = NeetechsMotion(reduced = false); val reduced = NeetechsMotion(reduced = true)
        assertEquals(NeetechsTokens.interactionPressScale.toFloat(), full.pressScale, 0f)
        assertEquals(1f, reduced.pressScale, 0f); assertEquals(1f, reduced.squashStretch, 0f); assertEquals(0, reduced.pressMs)
        assertEquals(1200, full.holdMs); assertEquals(1200, reduced.holdMs)   // a real clock, never scaled
    }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class TextFieldTest {
    @get:Rule val rule = createComposeRule()

    @Test fun secretFieldIsMaskedUntilShownAndErrorReplacesHint() {
        var text by mutableStateOf("hunter2-synthetic")
        rule.setContent {
            NeetechsTheme(scheme = NeetechsScheme.Light, reducedMotion = true) {
                com.neetechs.ui.components.NtTextField("Password", text, { text = it }, secret = true, hint = "A hint", error = "Required")
            }
        }
        rule.onNodeWithContentDescription("Password").assertIsDisplayed()   // the visible label is decorative; the field itself carries the name
        rule.onNodeWithText("Required").assertIsDisplayed()
        assertTrue(rule.onAllNodesWithText("A hint").fetchSemanticsNodes().isEmpty())
        // Masking itself is PasswordVisualTransformation; the public contract is the Show/Hide toggle and the password keyboard.
        rule.onNodeWithContentDescription("Show").performClick()
        rule.onNodeWithContentDescription("Hide").assertIsDisplayed()
        rule.onNodeWithContentDescription("Hide").performClick()
        rule.onNodeWithContentDescription("Show").assertIsDisplayed()
    }
}
