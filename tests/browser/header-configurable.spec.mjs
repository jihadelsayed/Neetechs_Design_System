import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Configurable header in a real browser: variants, layouts, keyboard, slots,
// session states, themes, RTL and axe.

async function load(page, query = '', theme = 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/tests/pages/header-configurable.html${query ? `?${query}` : ''}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((t) => document.documentElement.setAttribute('data-nt-theme', t), theme);
}

const header = (page) => page.locator('#demo-header');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('has no axe violations on desktop and mobile in light and dark', async ({ page }) => {
  for (const [width, theme] of [[1280, 'dark'], [1280, 'light'], [390, 'dark']]) {
    await page.setViewportSize({ width, height: 800 });
    await load(page, '', theme);
    const results = await new AxeBuilder({ page }).include('#header-host').analyze();
    expect(results.violations, `${width} ${theme}: ${results.violations.map(({ id, help }) => `${id}: ${help}`).join('\n')}`).toEqual([]);
  }
});

test('desktop shows navigation, search, actions and account without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  await expect(header(page).locator('.nt-navbar')).toBeVisible();
  await expect(header(page).locator('button.nt-header__search')).toBeVisible();
  await expect(header(page).locator('#demo-header-account-trigger')).toBeVisible();
  await expect(header(page).locator('.nt-header__mobile-trigger')).toBeHidden();
  await expect(header(page).locator('[data-nt-header-item="converter"]')).toHaveAttribute('aria-current', 'page');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('dropdown with nested sections: keyboard open, Escape restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  const trigger = header(page).locator('#demo-header-nav-1-trigger');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const panel = header(page).locator('#demo-header-nav-1-panel');
  await expect(panel.getByRole('group', { name: 'More tools' })).toBeVisible();
  await expect(panel.getByRole('link', { name: 'Docs (opens in a new tab)' })).toHaveAttribute('target', '_blank');
  const z = await panel.evaluate((el) => getComputedStyle(el.closest('.nt-header')).zIndex);
  const tokenZ = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--nt-z-header').trim());
  expect(z).toBe(tokenZ);
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('internal links route through the host and keep slot content across updates', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  await expect(page.locator('#usage-indicator')).toBeVisible();
  await header(page).locator('[data-nt-header-item="reports"]').click();
  expect(await page.evaluate(() => window.headerFixture.routed)).toEqual(['/reports']);
  await expect(header(page).locator('[data-nt-header-item="reports"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#demo-header [data-nt-header-slot="actions"] #usage-indicator')).toHaveCount(1);
  await page.evaluate(() => window.headerFixture.nav.setBadge('header', 'reports', { value: 5, label: '5 pending' }));
  await expect(header(page).locator('[data-nt-header-item="reports"] .nt-sr-only')).toHaveText('5 pending');
  await expect(page.locator('#usage-indicator')).toHaveCount(1);
});

test('host actions are reported, not performed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  await header(page).locator('button.nt-header__search').click();
  await header(page).locator('#demo-header-account-trigger').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  expect(await page.evaluate(() => window.headerFixture.actions)).toEqual(['open-search', 'host.logout']);
  await expect(header(page).locator('#demo-header-account-trigger')).toBeFocused();
});

test('mobile: hamburger opens an accessible drawer with nested sections; Escape closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page);
  const trigger = header(page).locator('.nt-header__mobile-trigger');
  await expect(header(page).locator('.nt-navbar')).toBeHidden();
  await trigger.click();
  const drawer = page.locator('#demo-header-mobile');
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('group', { name: 'Products: More tools' })).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Search' })).toBeVisible();
  const size = await drawer.locator('.nt-mobile-nav__item').first().evaluate((el) => el.getBoundingClientRect().height);
  expect(size).toBeGreaterThanOrEqual(24);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('long labels and Arabic RTL do not overflow at phone, tablet and desktop widths', async ({ page }) => {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await load(page, 'long&dir=rtl');
    await expect(header(page)).toHaveAttribute('dir', 'rtl');
    expect(await overflow(page), `${width}`).toBeLessThanOrEqual(0);
    const box = await header(page).boundingBox();
    expect(box.width, `${width}`).toBeLessThanOrEqual(width);
  }
});

test('every variant renders from the same markup and styles', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const expectations = {
    dashboard: { nav: true, search: true, account: true, position: 'sticky' },
    public: { nav: true, search: false, account: true, position: 'relative' },
    minimal: { nav: false, search: false, account: true, position: 'relative' },
    auth: { nav: false, search: false, account: false, position: 'relative' },
    transparent: { nav: true, search: false, account: true, position: 'relative' },
    compact: { nav: true, search: true, account: true, position: 'sticky' },
    custom: { nav: true, search: true, account: true, position: 'relative' },
  };
  for (const [variant, expected] of Object.entries(expectations)) {
    await load(page, `variant=${variant}`);
    await expect(header(page)).toHaveClass(new RegExp(`nt-header--${variant}`));
    await expect(header(page).locator('.nt-navbar'), variant).toHaveCount(expected.nav ? 1 : 0);
    await expect(header(page).locator('button.nt-header__search'), variant).toHaveCount(expected.search ? 1 : 0);
    await expect(header(page).locator('#demo-header-account-trigger'), variant).toHaveCount(expected.account ? 1 : 0);
    await expect(header(page), variant).toHaveCSS('position', expected.position);
  }
  await load(page, 'variant=transparent');
  await expect(header(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await load(page, 'variant=compact');
  const compact = (await header(page).boundingBox()).height;
  await load(page, 'variant=dashboard');
  expect(compact).toBeLessThan((await header(page).boundingBox()).height);
});

test('session states show text and an icon, never a fake identity', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'account=loading');
  await expect(header(page).getByRole('status', { name: 'Checking account' })).toBeVisible();
  for (const state of ['expired', 'unavailable']) {
    await load(page, `account=${state}`);
    const trigger = header(page).locator('#demo-header-account-trigger');
    await trigger.click();
    await expect(header(page).locator(`[data-nt-session-state="${state}"]`)).toBeVisible();
    await expect(header(page).locator('.nt-profile-menu__name')).toHaveCount(0);
    await expect(trigger.locator('svg')).toHaveCount(1);
  }
  await load(page, 'account=guest');
  await header(page).locator('#demo-header-account-trigger').click();
  await expect(header(page).getByRole('link', { name: 'Register' })).toBeVisible();
});

test('works in light, dark and high-contrast themes with visible focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const theme of ['light', 'dark', 'high-contrast']) {
    await load(page, '', theme);
    const link = header(page).locator('[data-nt-header-item="reports"]');
    await link.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const outline = await link.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline, theme).not.toBe('none');
    const colors = await header(page).evaluate((el) => ({ fg: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor }));
    expect(colors.fg, theme).not.toBe(colors.bg);
  }
});

test('entries that do not fit move to one More menu, once each', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/playground/index.html?bare&theme=light');
  const nav = page.locator('.nt-navbar__list');
  await expect(page.locator('#nt-header-more-trigger')).toBeVisible();
  const total = await nav.locator('[data-nt-header-item]').count();
  expect(new Set(await nav.locator('[data-nt-header-item]').evaluateAll((all) => all.filter((el) => !el.closest('.nt-navbar__item[hidden]')).map((el) => el.dataset.ntHeaderItem))).size).toBe(4);
  expect(total).toBeGreaterThan(4);
  await page.locator('#nt-header-more-trigger').click();
  await expect(page.locator('#nt-header-more-panel')).toContainText('Support');
  await page.setViewportSize({ width: 1900, height: 900 });
  await expect(page.locator('#nt-header-more-trigger')).toBeHidden();
  await expect(page.locator('#nt-header-more-panel [data-nt-header-item]')).toHaveCount(0);
});
