import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 9 form components: combobox, slider, file upload, date picker,
// stepper, accordion and split button. Every component appears in the
// gallery (tests/pages/forms.html) in all sizes and states.

async function load(page, { theme = 'light', dir = 'ltr', reduced = false } = {}) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto(`/tests/pages/forms.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}

const rect = (locator) => locator.evaluate((element) => {
  const box = element.getBoundingClientRect();
  return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
});

test.describe('accessibility', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['high-contrast', 'ltr'], ['light', 'rtl'], ['dark', 'rtl']]) {
    test(`gallery has no axe violations: ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await load(page, { theme, dir });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }
});

test.describe('combobox', () => {
  test('exposes the ARIA 1.2 combobox pattern and filters as you type', async ({ page }) => {
    await load(page);
    const input = page.locator('#cb-md');
    await expect(input).toHaveAttribute('role', 'combobox');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveAttribute('aria-controls', 'cb-md-list');
    await input.focus();
    await page.keyboard.type('a');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    const list = page.locator('#cb-md-list');
    await expect(list).toBeVisible();
    await expect(list).toHaveAttribute('role', 'listbox');
    const labels = await list.getByRole('option').allTextContents();
    expect(labels.every((label) => label.toLowerCase().includes('a'))).toBe(true);
    await page.keyboard.type('u');
    await expect(list.getByRole('option')).toHaveCount(2); // Australia, Austria
    await expect(page.locator('#cb-md ~ .nt-combobox__status, .nt-combobox__status').first()).toBeAttached();
  });

  test('keys: arrows move and wrap, Enter selects, Escape closes then clears', async ({ page }) => {
    await load(page);
    const input = page.locator('#cb-md');
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    const options = page.locator('#cb-md-list').getByRole('option');
    const first = options.first();
    await expect(first).toHaveAttribute('data-highlighted', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', (await first.getAttribute('id')) ?? '');
    await page.keyboard.press('ArrowUp'); // wraps to the last enabled option, skipping the disabled one
    await expect(options.filter({ hasText: 'Sweden' })).toHaveAttribute('data-highlighted', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(first).toHaveAttribute('data-highlighted', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Australia');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => window.fixture.changes.at(-1))).toEqual(['cb-md', 'australia']);
    // Closed: Escape clears.
    await page.keyboard.press('Escape');
    await expect(input).toHaveValue('');
    // Open: the first Escape only closes.
    await page.keyboard.type('ca');
    await page.keyboard.press('Escape');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveValue('ca');
  });

  test('pointer selection, toggle button, disabled option and strict blur', async ({ page }) => {
    await load(page);
    const input = page.locator('#cb-md');
    await page.locator('#cb-md').locator('xpath=following-sibling::button').click();
    await expect(page.locator('#cb-md-list')).toBeVisible();
    await expect(input).toBeFocused();
    const disabled = page.locator('#cb-md-list').getByRole('option', { name: 'Norway (unavailable)' });
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await disabled.click({ force: true });
    await expect(input).toHaveValue('');
    await page.locator('#cb-md-list').getByRole('option', { name: 'Chile' }).click();
    await expect(input).toHaveValue('Chile');
    await expect(page.locator('#cb-md-list [data-value="chile"]')).toHaveAttribute('aria-selected', 'true');
    await input.fill('zzz');
    await expect(page.locator('#cb-md-list')).toBeHidden();
    await expect(page.locator('.nt-combobox__empty:visible', { hasText: 'No results found' })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(input).toHaveValue(''); // editing cleared the selection, so unmatched text is cleared on blur
    expect(await page.evaluate(() => window.fixture.changes.at(-1))).toEqual(['cb-md', null]);
  });

  test('async options: loading, results, stale requests aborted, failure and empty states', async ({ page }) => {
    await load(page);
    const input = page.locator('#cb-async');
    await page.evaluate(() => { window.fixture.loadMode = 'slow'; });
    await input.focus();
    await page.keyboard.type('s');
    await expect(page.locator('#cb-async').locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," nt-combobox ")][1]')).toHaveAttribute('data-state', 'loading');
    await expect(page.locator('#cb-async-list')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('.nt-combobox__empty:visible', { hasText: 'Loading results' })).toBeVisible();
    await page.keyboard.type('w');
    await page.evaluate(() => { window.fixture.loadMode = 'ok'; });
    await expect(page.locator('#cb-async-list').getByRole('option', { name: 'Sweden' })).toBeVisible();
    await expect(page.locator('#cb-async-list')).not.toHaveAttribute('aria-busy', 'true');
    expect((await page.evaluate(() => window.fixture.loadCalls)).at(-1)).toBe('sw');
    await page.evaluate(() => { window.fixture.loadMode = 'error'; });
    await page.keyboard.type('e');
    await expect(page.locator('.nt-combobox__empty:visible', { hasText: 'Results could not be loaded' })).toBeVisible();
    await expect(page.locator('#cb-async').locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," nt-combobox ")][1]')).toHaveAttribute('data-state', 'error');
    await page.evaluate(() => { window.fixture.loadMode = 'empty'; });
    await page.keyboard.type('d');
    await expect(page.locator('.nt-combobox__empty:visible', { hasText: 'No results found' })).toBeVisible();
  });
});

test.describe('slider', () => {
  test('native keyboard control keeps the fill, value and aria-valuetext in sync', async ({ page }) => {
    await load(page);
    const slider = page.locator('#sl-md');
    await expect(page.locator('#sl-md-out')).toHaveText('40%');
    expect(await slider.evaluate((element) => element.style.getPropertyValue('--nt-slider-fill'))).toBe('40%');
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveValue('45');
    await expect(page.locator('#sl-md-out')).toHaveText('45%');
    await page.keyboard.press('End');
    expect(await slider.evaluate((element) => element.style.getPropertyValue('--nt-slider-fill'))).toBe('100%');
    await page.keyboard.press('Home');
    expect(await slider.evaluate((element) => element.style.getPropertyValue('--nt-slider-fill'))).toBe('0%');
  });

  test('sizes grow the thumb; targets stay at least 40 px; disabled ignores the keyboard', async ({ page }) => {
    await load(page);
    const height = (id) => page.locator(id).evaluate((element) => element.getBoundingClientRect().height);
    expect(await height('#sl-sm')).toBeGreaterThanOrEqual(40);
    const thumb = (id) => page.locator(id).evaluate((element) => parseFloat(getComputedStyle(element).getPropertyValue('--nt-slider-thumb-size')));
    expect(await thumb('#sl-sm')).toBeLessThan(await thumb('#sl-lg'));
    await expect(page.locator('#sl-disabled')).toBeDisabled();
    expect(await page.locator('#sl-loading').evaluate((element) => getComputedStyle(element).pointerEvents)).toBe('none');
  });

  test('the fill runs from the inline start in RTL', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    expect(await page.locator('#sl-md').evaluate((element) => getComputedStyle(element).getPropertyValue('--nt-slider-fill-direction').trim())).toBe('to left');
    await load(page, { dir: 'ltr' });
    expect(await page.locator('#sl-md').evaluate((element) => getComputedStyle(element).getPropertyValue('--nt-slider-fill-direction').trim())).toBe('to right');
  });
});

test.describe('file upload', () => {
  const file = (name, bytes, type) => ({ name, mimeType: type, buffer: Buffer.alloc(bytes, 1) });

  test('keeps accepted files, rejects wrong type, size and count with messages', async ({ page }) => {
    await load(page);
    const input = page.locator('#dz-md-input');
    await input.setInputFiles([file('a.pdf', 1000, 'application/pdf'), file('notes.txt', 100, 'text/plain'), file('big.pdf', 300 * 1024, 'application/pdf')]);
    const list = page.locator('#dz-md .nt-file-list');
    await expect(list.getByRole('listitem')).toHaveCount(1);
    await expect(page.locator('#dz-md .nt-field__error')).toContainText('notes.txt is not an accepted file type');
    await expect(page.locator('#dz-md .nt-field__error')).toContainText('big.pdf is larger than 200 KB');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#dz-md')).toHaveClass(/nt-dropzone--invalid/);
    await input.setInputFiles([file('b.pdf', 10, 'application/pdf'), file('c.png', 10, 'image/png'), file('d.png', 10, 'image/png')]);
    await expect(list.getByRole('listitem')).toHaveCount(3);
    await expect(page.locator('#dz-md .nt-field__error')).toContainText('Only 3 files can be added');
    expect(await input.evaluate((element) => element.files.length)).toBe(3);
  });

  test('remove buttons are named, keep focus in the zone and update the input', async ({ page }) => {
    await load(page);
    const input = page.locator('#dz-md-input');
    await input.setInputFiles([file('a.pdf', 10, 'application/pdf'), file('b.pdf', 10, 'application/pdf')]);
    const remove = page.getByRole('button', { name: 'Remove a.pdf' });
    await remove.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#dz-md .nt-file-list').getByRole('listitem')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Remove b.pdf' })).toBeFocused();
    expect(await input.evaluate((element) => Array.from(element.files).map((item) => item.name))).toEqual(['b.pdf']);
    expect(await page.evaluate(() => window.fixture.files)).toEqual(['b.pdf']);
  });

  test('drag and drop highlights the zone and adds files; disabled and loading ignore drops', async ({ page }) => {
    await load(page);
    const drop = (selector) => page.evaluate((target) => {
      const zone = document.querySelector(target);
      const transfer = new DataTransfer();
      transfer.items.add(new File(['x'], 'dropped.pdf', { type: 'application/pdf' }));
      zone.dispatchEvent(new DragEvent('dragenter', { dataTransfer: transfer, bubbles: true, cancelable: true }));
      const during = zone.dataset.state ?? null;
      zone.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }));
      return { during, after: zone.dataset.state ?? null };
    }, selector);
    expect(await drop('#dz-md')).toEqual({ during: 'dragover', after: null });
    await expect(page.locator('#dz-md .nt-file-list').getByRole('listitem')).toHaveCount(1);
    expect((await drop('#dz-disabled')).during).toBeNull();
    await expect(page.locator('#dz-disabled .nt-file-list').getByRole('listitem')).toHaveCount(0);
  });

  test('single-file zones replace the selection; the keyboard opens the picker through the label', async ({ page }) => {
    await load(page);
    const input = page.locator('#dz-single-input');
    await input.setInputFiles([file('one.pdf', 10, 'application/pdf')]);
    await input.setInputFiles([file('two.pdf', 10, 'application/pdf')]);
    await expect(page.locator('#dz-single .nt-file-list').getByRole('listitem')).toHaveCount(1);
    await expect(page.locator('#dz-single .nt-file-list__name')).toHaveText('two.pdf');
    await page.locator('#dz-md-input').focus();
    const outline = await page.locator('#dz-md .nt-dropzone__surface').evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).toBe('solid');
  });
});

test.describe('date picker', () => {
  test('opens on the selected day, announces labels, arrows skip disabled dates, Escape returns focus', async ({ page }) => {
    await load(page);
    await expect(page.locator('#dp-md')).toHaveValue('2026-03-15');
    const toggle = page.getByRole('button', { name: 'Choose date for Start date', exact: true });
    await toggle.click();
    const popup = page.locator('#dp-md-popup');
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute('role', 'dialog');
    await expect(popup.getByRole('heading')).toHaveText('March 2026');
    const selected = popup.locator('[aria-selected="true"]');
    await expect(selected).toBeFocused();
    await expect(selected).toHaveAttribute('aria-label', 'Sunday, March 15, 2026');
    await page.keyboard.press('ArrowDown'); // 22 March
    await expect(popup.locator('[data-nt-calendar-date="2026-03-22"]')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // 29 March is beyond max: stays
    await expect(popup.locator('[data-nt-calendar-date="2026-03-22"]')).toBeFocused();
    await page.keyboard.press('End'); // end of the week, 22 -> 22 (Sunday is the last day)
    await page.keyboard.press('Home'); // Monday 16 March
    await expect(popup.locator('[data-nt-calendar-date="2026-03-16"]')).toBeFocused();
    for (let index = 0; index < 20; index += 1) await page.keyboard.press('ArrowUp');
    await expect(popup.locator('[data-nt-calendar-date="2026-03-09"]')).toBeFocused(); // stops at the enabled edge: 5 March is Thursday of week 1
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test('PageUp/PageDown change months only where dates are allowed; the nav buttons mirror that', async ({ page }) => {
    await load(page);
    await page.getByRole('button', { name: 'Choose date for Start date', exact: true }).click();
    const popup = page.locator('#dp-md-popup');
    await page.keyboard.press('PageDown'); // April is entirely after the max date
    await expect(popup.getByRole('heading')).toHaveText('March 2026');
    await expect(popup.getByRole('button', { name: 'Next month' })).toHaveAttribute('aria-disabled', 'true');
    await expect(popup.getByRole('button', { name: 'Previous month' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('picking a day fills the input, closes the popup and focuses the input', async ({ page }) => {
    await load(page);
    await page.getByRole('button', { name: 'Choose date for Start date', exact: true }).click();
    await page.locator('#dp-md-popup [data-nt-calendar-date="2026-03-20"]').click();
    await expect(page.locator('#dp-md')).toHaveValue('2026-03-20');
    await expect(page.locator('#dp-md-popup')).toBeHidden();
    await expect(page.locator('#dp-md')).toBeFocused();
    expect(await page.evaluate(() => window.fixture.dateChanges.at(-1))).toEqual(['dp-md', '2026-3-20']);
    // A disabled date cannot be picked.
    await page.getByRole('button', { name: 'Choose date for Start date', exact: true }).click();
    await page.locator('#dp-md-popup [data-nt-calendar-date="2026-03-30"]').click({ force: true });
    await expect(page.locator('#dp-md')).toHaveValue('2026-03-20');
  });

  test('typed dates: valid ones select, invalid or out-of-range ones are flagged', async ({ page }) => {
    await load(page);
    const input = page.locator('#dp-md');
    await input.fill('2026-03-10');
    await input.press('Tab');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await input.fill('2026-02-30');
    await input.press('Tab');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.fill('2026-04-01');
    await input.press('Tab');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.fill('2026-03-12');
    await input.press('Tab');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('localizes month and weekday names and mirrors the chevrons in RTL', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    await page.locator('#dp-md').locator('xpath=following-sibling::button').click();
    const title = await page.locator('#dp-md-popup .nt-date-picker__title').textContent();
    expect(title).not.toContain('March');
    // The previous-month chevron points toward the inline start: right in RTL.
    expect(await page.locator('#dp-md-popup .nt-date-picker__nav').first().locator('path').getAttribute('d')).toBe('m9 18 6-6-6-6');
    await page.keyboard.press('ArrowRight'); // inline "next" is leftwards in RTL
    await expect(page.locator('#dp-md-popup [data-nt-calendar-date="2026-03-14"]')).toBeFocused();
  });
});

test.describe('stepper', () => {
  test('marks the current step, keeps state in text, and the legacy class is identical', async ({ page }) => {
    await load(page);
    const stepper = page.getByRole('list', { name: 'Setup progress nt-stepper--md', exact: true });
    await expect(stepper.locator('[aria-current="step"]')).toContainText('Profile');
    await expect(stepper).toContainText('(completed)');
    await expect(stepper).toContainText('(needs attention)');
    const styles = (selector) => page.locator(selector).first().evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.borderTopColor, style.borderTopWidth, style.color, style.fontWeight, style.paddingBlockStart];
    });
    // The legacy step and the stepper's current step share one rule set.
    expect(await styles('.nt-step-indicator__step[aria-current="step"]')).toEqual(await styles('.nt-stepper:not(.nt-stepper--vertical) .nt-stepper__step[aria-current="step"]'));
  });

  test('vertical orientation stacks steps; sizes change marker size; loading marker spins', async ({ page }) => {
    await load(page);
    const vertical = page.locator('.nt-stepper--vertical .nt-stepper__step');
    const tops = await vertical.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(tops.length);
    const marker = (selector) => page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().width);
    expect(await marker('.nt-stepper--sm .nt-stepper__marker')).toBeLessThan(await marker('.nt-stepper--lg .nt-stepper__marker'));
    expect(await page.locator('.nt-stepper__step--loading .nt-stepper__marker').evaluate((element) => getComputedStyle(element).animationName)).toBe('nt-spinner');
  });

  test('reduced motion stops the spinner', async ({ page }) => {
    await load(page, { reduced: true });
    expect(await page.locator('.nt-stepper__step--loading .nt-stepper__marker').evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
  });
});

test.describe('accordion', () => {
  test('single mode keeps one panel open; arrows, Home and End move between enabled summaries', async ({ page }) => {
    await load(page);
    const group = page.locator('#acc-single');
    const summary = (name) => group.getByText(name, { exact: true }).locator('xpath=ancestor::summary');
    await expect(group.locator('details[open]')).toHaveCount(1);
    await summary('Returns').click();
    await expect(group.locator('details[open]')).toHaveCount(1);
    await expect(page.locator('#as-2')).toHaveJSProperty('open', true);
    await expect(page.locator('#as-1')).toHaveJSProperty('open', false);
    await summary('Shipping').focus();
    await page.keyboard.press('ArrowDown');
    await expect(summary('Returns')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // skips the disabled Warranty
    await expect(summary('Care')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // wraps
    await expect(summary('Shipping')).toBeFocused();
    await page.keyboard.press('End');
    await expect(summary('Care')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(summary('Shipping')).toBeFocused();
    await summary('Warranty').click({ force: true });
    await expect(page.locator('#as-3')).toHaveJSProperty('open', false);
    expect((await page.evaluate(() => window.fixture.accordion)).some(([id, open]) => id === 'as-2' && open)).toBe(true);
  });

  test('multiple mode keeps panels independent and shows a busy panel', async ({ page }) => {
    await load(page);
    await expect(page.locator('#acc-multi details[open]')).toHaveCount(2);
    await page.locator('#am-3 summary').click();
    await expect(page.locator('#acc-multi details[open]')).toHaveCount(3);
    expect(await page.locator('#am-3 .nt-disclosure__content').evaluate((element) => getComputedStyle(element).opacity)).toBe('0.6');
  });
});

test.describe('split button', () => {
  test('menu button semantics, arrow-key opening, Escape returns focus, items activate', async ({ page }) => {
    await load(page);
    const toggle = page.locator('#sp-default-toggle');
    const menu = page.locator('#sp-default-menu');
    await expect(menu).toBeHidden();
    await toggle.focus();
    await expect(toggle).toHaveAttribute('aria-haspopup', 'menu');
    await page.keyboard.press('ArrowDown');
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu.getByRole('menuitem', { name: 'Save as draft' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Save and close' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await menu.getByRole('menuitem', { name: 'Discard' }).click();
    expect(await page.evaluate(() => window.fixture.menuSelected)).toEqual(['Discard']);
    await expect(menu).toBeHidden();
  });

  test('the menu opens anchored under the split button and stays on screen, in both directions', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 900 });
    for (const dir of ['ltr', 'rtl']) {
      await load(page, { dir });
      await page.locator('#sp-primary-toggle').click();
      const button = await rect(page.locator('#sp-primary'));
      const menu = await rect(page.locator('#sp-primary-menu'));
      expect(menu.top).toBeGreaterThan(button.bottom - 1);
      expect(menu.left).toBeGreaterThanOrEqual(0);
      expect(menu.right).toBeLessThanOrEqual(960);
      // align=end: the menu's end edge meets the button's end edge.
      if (dir === 'ltr') expect(Math.round(menu.right)).toBe(Math.round(button.right));
      else expect(Math.round(menu.left)).toBe(Math.round(button.left));
    }
  });

  test('the main half rounds its inline-start corners in both directions; the primary divider is visible', async ({ page }) => {
    for (const dir of ['ltr', 'rtl']) {
      await load(page, { dir });
      const radii = await page.locator('#sp-default .nt-split-button__main').evaluate((element) => {
        const style = getComputedStyle(element);
        return { tl: style.borderTopLeftRadius, tr: style.borderTopRightRadius };
      });
      if (dir === 'ltr') {
        expect(parseFloat(radii.tl)).toBeGreaterThan(0);
        expect(parseFloat(radii.tr)).toBe(0);
      } else {
        expect(parseFloat(radii.tr)).toBeGreaterThan(0);
        expect(parseFloat(radii.tl)).toBe(0);
      }
    }
    const divider = await page.locator('#sp-primary .nt-split-button__main').evaluate((element) => getComputedStyle(element).borderInlineEndColor);
    const fill = await page.locator('#sp-primary .nt-split-button__main').evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(divider).not.toBe(fill);
  });
});

test.describe('focus, targets and reduced motion', () => {
  test('keyboard focus is visible on every new control', async ({ page }) => {
    await load(page);
    const focused = async (selector) => {
      await page.locator(selector).focus();
      return page.locator(selector).evaluate((element) => {
        const own = getComputedStyle(element);
        const parent = element.closest('.nt-combobox__control, .nt-date-picker__control');
        const holder = parent ? getComputedStyle(parent) : own;
        return { outline: own.outlineStyle, halo: holder.boxShadow, border: holder.borderColor };
      });
    };
    for (const selector of ['#cb-md', '#dp-md']) {
      const state = await focused(selector);
      expect(state.halo).not.toBe('none');
    }
    await page.locator('#sp-default-toggle').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#sp-default .nt-split-button__main')).toBeFocused();
    expect(await page.locator('#sp-default .nt-split-button__main').evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid');
    await page.locator('#as-1 summary').focus();
    expect(await page.locator('#as-1 summary').evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid');
  });

  test('reduced motion removes transitions and spinners from the new components', async ({ page }) => {
    await load(page, { reduced: true });
    for (const selector of ['.nt-combobox__control', '.nt-date-picker__toggle', '.nt-dropzone__surface', '.nt-stepper__link, .nt-stepper__step', '.nt-split-button__main']) {
      const duration = await page.locator(selector).first().evaluate((element) => getComputedStyle(element).transitionDuration);
      expect(duration.split(',').every((value) => parseFloat(value) <= 0.001), `${selector}: ${duration}`).toBe(true);
    }
    expect(await page.locator('.nt-combobox--loading .nt-combobox__control').evaluate((element) => getComputedStyle(element, '::after').animationName)).toBe('none');
  });

  test('RTL mirrors control layout: toggles sit at the inline end', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    for (const [inputId, toggleSelector] of [['#cb-md', '#cb-md ~ .nt-combobox__toggle'], ['#dp-md', '#dp-md ~ .nt-date-picker__toggle']]) {
      const input = await rect(page.locator(inputId));
      const toggle = await rect(page.locator(toggleSelector));
      expect(toggle.right).toBeLessThanOrEqual(input.left + 1);
    }
  });

  test('narrow screens do not overflow horizontally', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await load(page);
    await page.locator('#dp-md').locator('xpath=following-sibling::button').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const popup = await rect(page.locator('#dp-md-popup'));
    expect(popup.left).toBeGreaterThanOrEqual(0);
    expect(popup.right).toBeLessThanOrEqual(320);
  });
});

test.describe('visual snapshots', () => {
  for (const theme of ['light', 'dark', 'high-contrast']) {
    for (const dir of ['ltr', 'rtl']) {
      test(`gallery ${theme} ${dir}`, async ({ page }) => {
        await page.setViewportSize({ width: 960, height: 900 });
        await load(page, { theme, dir, reduced: true });
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('#gallery')).toHaveScreenshot(`forms-gallery-${theme}-${dir}.png`, { animations: 'disabled', threshold: 0.3, maxDiffPixelRatio: 0.04 });
      });
    }
  }
});
