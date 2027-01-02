// SPDX-License-Identifier: MIT
package com.neetechs.ui

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.neetechs.ui.components.*
import com.neetechs.ui.theme.NeetechsTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowDialog

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "en-rUS")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FieldsTest {
    @get:Rule val rule = createComposeRule()

    @Test fun aSelectFieldSaysItsNameAndValueAndOffersEveryOption() {
        var at by mutableStateOf<Int?>(null)
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtSelectField("Folder", listOf("Home", "Work"), at, { at = it }) } }
        rule.onNodeWithContentDescription("Folder, Not set").performClick()
        rule.onNodeWithText("Work").performClick()
        assertEquals(1, at)
        rule.onAllNodesWithTag("select-options").assertCountEquals(0)          // choosing closes it
        rule.onNodeWithContentDescription("Folder, Work").performClick()
        rule.onNodeWithText("Work").assertIsSelected()
    }

    @Test fun aDateIsPickedInThePhonesOwnPickerShownInWordsAndCanBeCleared() {
        var date by mutableStateOf("")
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtDateField("Expiry date", date, { date = it }) } }
        rule.onAllNodesWithContentDescription("Clear Expiry date").assertCountEquals(0)
        rule.onNodeWithContentDescription("Expiry date, Not set").performClick()
        rule.runOnUiThread { (ShadowDialog.getLatestDialog() as DatePickerDialog).run { updateDate(2027, 1, 9); getButton(DatePickerDialog.BUTTON_POSITIVE).performClick() } }
        rule.waitForIdle(); org.robolectric.shadows.ShadowLooper.idleMainLooper()
        assertEquals("2027-02-09", date)
        rule.onNodeWithContentDescription("Expiry date, Feb 9, 2027").assertIsDisplayed()
        rule.onNodeWithContentDescription("Clear Expiry date").performClick()
        assertEquals("", date)
    }

    @Test fun aTimeIsPickedInThePhonesOwnPicker() {
        var time by mutableStateOf("09:00")
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtTimeField("Time", time, { time = it }) } }
        rule.onNodeWithContentDescription("Time, 9:00", substring = true).performClick()
        rule.runOnUiThread { (ShadowDialog.getLatestDialog() as TimePickerDialog).run { updateTime(17, 5); getButton(TimePickerDialog.BUTTON_POSITIVE).performClick() } }
        rule.waitForIdle(); org.robolectric.shadows.ShadowLooper.idleMainLooper()
        assertEquals("17:05", time)
    }

    @Test fun aDialogCanHoldAFieldAndRefuseToFinish() {
        var confirmed = 0
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtDialog("New folder", null, "Save", "Cancel", { confirmed++ }, {}, confirmEnabled = false) { NtTextField("Name", "", {}) } } }
        rule.onNodeWithContentDescription("Name").assertIsDisplayed()
        rule.onNodeWithTag("dialog-confirm").assertIsNotEnabled().performClick()
        assertEquals(0, confirmed)
    }

    @Test fun anImageTileIsAButtonWithANameEvenBeforeItsPictureArrives() {
        var opened = 0
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtImageTile(null, "Front view", { opened++ }) } }
        rule.onNodeWithContentDescription("Front view").performClick()
        assertEquals(1, opened)
    }

    @Test fun loadingRowsAreOneAnnouncementNotManyEmptyRows() {
        rule.setContent { NeetechsTheme(reducedMotion = true) { NtLoadingRows(4) } }
        rule.onAllNodesWithContentDescription("Working").assertCountEquals(1)
    }

    @Test @Config(qualifiers = "ar-rEG") fun datesAndTimesUseTheDigitsOfTheLanguage() {
        rule.setContent { NeetechsTheme(reducedMotion = true) { androidx.compose.foundation.layout.Column { NtDateField("d", "2027-02-09", {}); NtTimeField("t", "17:05", {}) } } }
        rule.onNodeWithContentDescription("٢٠٢٧", substring = true).assertIsDisplayed()
        rule.onNodeWithContentDescription("٠٥", substring = true).assertExists()
    }
}
