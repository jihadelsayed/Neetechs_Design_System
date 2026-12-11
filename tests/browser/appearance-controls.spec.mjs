import { expect, test } from '@playwright/test';

// Appearance manager controls in a real browser: native radio keyboard
// behaviour, live switching, persistence across reloads, high-contrast
// precedence over custom themes, menu keyboard support, locking and RTL.

async function load(page, query = '', { contrast = 'no-preference' } = {}) {
  await page.emulateMedia({ colorScheme: 'light', contrast, forcedColors: 'none', reducedMotion: 'reduce' });
  await page.goto(`/tests/pages/appearance.html${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
}

const rootAttr = (page, name) => page.locator('html').getAttribute(name);
const rootProp = (page, name) => page.evaluate((n) => document.documentElement.style.getPropertyValue(n), name);
const panel = (page) => page.locator('#panel-host');

// Radios are visually hidden inside segmented controls; users click the label.
async function choose(input) {
  const target = input.first();
  const id = await target.getAttribute('id');
  await target.page().locator(`label[for="${id}"]`).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/pages/tokens.html');
  await page.evaluate(() => { localStorage.clear(); document.cookie = 'nt_theme=; max-age=0; path=/'; });
});

test('renders every panel section with accessible names', async ({ page }) => {
  await load(page);
  const host = panel(page);
  await expect(host.getByRole('group', { name: 'Theme' })).toHaveCount(2);
  await expect(host.getByRole('group', { name: 'Density' })).toBeVisible();
  await expect(host.getByRole('group', { name: 'Accent' })).toBeVisible();
  await expect(host.getByRole('radio', { name: 'Light' }).first()).toBeChecked();
  await expect(host.getByRole('radio', { name: 'Ocean (demo)' })).toHaveCount(2);
  await expect(host.getByRole('button', { name: 'Reset to defaults' })).toBeVisible();
  await expect(host.locator('[role="status"]')).toHaveCount(1);
});

test('selecting a theme applies it to the document and syncs every control', async ({ page }) => {
  await load(page);
  await choose(panel(page).getByRole('radio', { name: 'Dark' }).first());
  expect(await rootAttr(page, 'data-nt-theme')).toBe('dark');
  await expect(panel(page).locator('.nt-choice-card__input[value="dark"]')).toBeChecked();
  await expect(page.locator('#menu-host [data-nt-appearance-theme="dark"]')).toHaveAttribute('aria-checked', 'true');
});

test('arrow keys move between theme radios and apply the choice', async ({ page }) => {
  await load(page);
  const light = panel(page).locator('.nt-segmented-control__input[value="light"]');
  await light.focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel(page).locator('.nt-segmented-control__input[value="dark"]').first()).toBeFocused();
  expect(await rootAttr(page, 'data-nt-theme')).toBe('dark');
});

test('custom theme applies its tokens and survives a reload', async ({ page }) => {
  await load(page);
  await choose(panel(page).locator('.nt-segmented-control__input[value="ocean"]'));
  expect(await rootAttr(page, 'data-nt-theme')).toBe('dark');
  expect(await rootAttr(page, 'data-nt-theme-custom')).toBe('ocean');
  expect(await rootProp(page, '--nt-bg-app')).toBe('#06121f');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  expect(await rootAttr(page, 'data-nt-theme-custom')).toBe('ocean');
  await expect(panel(page).locator('.nt-segmented-control__input[value="ocean"]')).toBeChecked();
});

test('high contrast outranks a custom theme', async ({ page }) => {
  await load(page);
  await choose(panel(page).locator('.nt-segmented-control__input[value="ocean"]'));
  await choose(panel(page).locator('.nt-segmented-control__input[value="high-contrast"]'));
  expect(await rootAttr(page, 'data-nt-contrast')).toBe('high');
  expect(await rootAttr(page, 'data-nt-theme-custom')).toBeNull();
  expect(await rootProp(page, '--nt-bg-app')).toBe('');
});

test('system contrast preference withholds custom tokens', async ({ page }) => {
  await load(page, '?theme=ocean', { contrast: 'more' });
  expect(await rootAttr(page, 'data-nt-contrast')).toBe('high');
  expect(await rootProp(page, '--nt-bg-app')).toBe('');
});

test('density and accent update the document', async ({ page }) => {
  await load(page);
  await choose(panel(page).getByRole('radio', { name: 'Compact' }));
  await choose(panel(page).getByRole('radio', { name: 'Green' }));
  expect(await rootAttr(page, 'data-nt-density')).toBe('compact');
  expect(await rootAttr(page, 'data-nt-accent')).toBe('green');
});

test('brand color input sets brand tokens and reports contrast', async ({ page }) => {
  await load(page);
  const input = panel(page).locator('input[type="color"][data-nt-appearance="primaryColor"]');
  await input.evaluate((el) => { el.value = '#0f766e'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  expect(await rootAttr(page, 'data-nt-brand')).toBe('');
  expect(await rootProp(page, '--nt-brand-primary')).toBe('#0f766e');
  await expect(panel(page).locator('[role="status"]')).toContainText('Contrast');
});

test('reset restores configured defaults and clears storage', async ({ page }) => {
  await load(page);
  await choose(panel(page).getByRole('radio', { name: 'Compact' }));
  await choose(panel(page).locator('.nt-segmented-control__input[value="ocean"]'));
  await panel(page).getByRole('button', { name: 'Reset to defaults' }).click();
  expect(await rootAttr(page, 'data-nt-theme')).toBe('light');
  expect(await rootAttr(page, 'data-nt-density')).toBe('comfortable');
  expect(await rootAttr(page, 'data-nt-theme-custom')).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('nt_appearance_selection'))).toBeNull();
  await expect(panel(page).getByRole('button', { name: 'Reset to defaults' })).toBeFocused();
});

test('theme menu opens from the keyboard and selects with Enter', async ({ page }) => {
  await load(page);
  const trigger = page.locator('#menu-host .nt-dropdown__trigger');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const dark = page.locator('#menu-host [data-nt-appearance-theme="dark"]');
  await dark.focus();
  await page.keyboard.press('Enter');
  expect(await rootAttr(page, 'data-nt-theme')).toBe('dark');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('locked configuration hides theme switchers but keeps other controls', async ({ page }) => {
  await load(page, '?locked=1&theme=dark');
  expect(await rootAttr(page, 'data-nt-theme')).toBe('dark');
  await expect(page.locator('[data-nt-appearance="theme"]')).toHaveCount(0);
  await expect(page.locator('#menu-host')).toBeEmpty();
  await expect(panel(page).getByRole('group', { name: 'Density' })).toBeVisible();
});

test('panel lays out without overflow in RTL and at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await load(page);
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const legend = await panel(page).locator('legend').first().evaluate((el) => getComputedStyle(el).textAlign);
  expect(['start', 'right']).toContain(legend);
});
