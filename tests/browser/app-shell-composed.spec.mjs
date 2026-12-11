import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Composed application shell: landmarks, skip link, region composition,
// standalone parity, disabled regions, drawer, one-call teardown, axe and
// visual snapshots in three themes, LTR and RTL.

async function load(page, query = '', theme = 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/tests/pages/app-shell-composed.html${query ? `?${query}` : ''}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((t) => document.documentElement.setAttribute('data-nt-theme', t), theme);
}

const shell = (page) => page.locator('#demo-shell');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const rect = (locator) => locator.evaluate((element) => {
  const box = element.getBoundingClientRect();
  return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width };
});

test('has no axe violations on desktop and mobile', async ({ page }) => {
  for (const [width, theme, query] of [[1280, 'dark', 'aside&banner'], [1280, 'light', ''], [390, 'dark', '']]) {
    await page.setViewportSize({ width, height: 800 });
    await load(page, query, theme);
    const results = await new AxeBuilder({ page }).include('#shell-root').analyze();
    expect(results.violations, `${width} ${theme}: ${results.violations.map(({ id, help }) => `${id}: ${help}`).join('\n')}`).toEqual([]);
  }
});

test('landmarks: one banner, navigation, main and contentinfo; aside when enabled', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'aside');
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Sidebar' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Related' })).toBeVisible();
});

test('skip link is the first tab stop and moves focus to main without changing the URL', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  const url = page.url();
  await page.keyboard.press('Tab');
  const skip = page.locator('[data-nt-shell-skip]');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#demo-shell-main')).toBeFocused();
  expect(page.url()).toBe(url);
});

test('desktop layout: sidebar column, header over content, footer at the bottom, collapse resizes the track', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  const frame = await rect(page.locator('#demo-sidebar'));
  const main = await rect(page.locator('.nt-app-shell__main'));
  expect(Math.round(frame.width)).toBe(256);
  expect(Math.round(main.left)).toBe(Math.round(frame.right));
  const header = await rect(page.locator('.nt-app-shell__header'));
  // The header bar spans the whole main column (a start-aligned bar once shrank to its content).
  expect(Math.round(header.width)).toBe(Math.round(main.width));
  expect(Math.round((await rect(page.locator('#demo-header'))).width)).toBe(Math.round(main.width));
  const content = await rect(page.locator('#demo-shell-main'));
  const footer = await rect(page.locator('#demo-footer'));
  expect(content.top).toBeGreaterThanOrEqual(header.bottom - 1);
  expect(footer.top).toBeGreaterThanOrEqual(content.bottom - 1);
  expect(Math.round(footer.bottom)).toBeGreaterThanOrEqual(800);
  await expect(page.locator('.nt-app-shell__menu-toggle')).toBeHidden();
  await page.locator('[data-nt-sidebar-collapse]').click();
  await expect.poll(async () => Math.round((await rect(page.locator('#demo-sidebar'))).width)).toBeLessThan(100);
  expect(Math.round((await rect(page.locator('.nt-app-shell__main'))).left)).toBeLessThan(100);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('a disabled sidebar removes its column; end position mirrors it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'no-sidebar');
  await expect(page.locator('[data-nt-shell-region="sidebar"]')).toHaveCount(0);
  expect(Math.round((await rect(page.locator('.nt-app-shell__main'))).left)).toBe(0);
  expect(await page.locator('#demo-shell').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(1);
  await load(page, 'position=end');
  const frame = await rect(page.locator('#demo-sidebar'));
  expect(Math.round(frame.right)).toBe(1280);
  await load(page, 'dir=rtl');
  expect(Math.round((await rect(page.locator('#demo-sidebar'))).right)).toBe(1280);
});

test('each region mounts with identical markup standalone and inside the shell', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const grab = () => page.evaluate(() => {
    const html = (selector) => document.querySelector(selector)?.innerHTML ?? null;
    return document.querySelector('#demo-shell')
      ? { header: html('[data-nt-shell-region="header"]'), sidebar: html('[data-nt-shell-region="sidebar"]'), footer: html('[data-nt-shell-region="footer"]') }
      : { header: html('#standalone-header'), sidebar: html('#standalone-sidebar'), footer: html('#standalone-footer') };
  });
  await load(page);
  const inShell = await grab();
  await load(page, 'standalone');
  const alone = await grab();
  expect(inShell.header).toBe(alone.header);
  expect(inShell.footer).toBe(alone.footer);
  expect(inShell.sidebar).toBe(alone.sidebar);
});

test('mobile: menu button opens the sidebar drawer, Escape restores focus to it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page);
  const toggle = page.locator('.nt-app-shell__menu-toggle');
  await expect(toggle).toBeVisible();
  const main = await rect(page.locator('.nt-app-shell__main'));
  expect(Math.round(main.left)).toBe(0);
  expect(Math.round(main.width)).toBe(390);
  await toggle.click();
  await expect(page.locator('#demo-sidebar-panel')).toHaveAttribute('data-state', 'open');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#demo-sidebar-panel')).toHaveAttribute('data-state', 'closed');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.locator('.nt-sidebar__group-trigger[data-nt-nav-id="settings"]').click();
  await page.locator('[data-nt-nav-id="team"]').click();
  await expect(page.locator('#demo-sidebar-panel')).toHaveAttribute('data-state', 'closed');
  expect(await page.evaluate(() => window.fixture.routed)).toEqual(['/settings/team']);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('one destroy() releases every listener, including an open drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page, 'aside&banner');
  expect((await page.evaluate(() => window.fixture.leaked())).length).toBeGreaterThan(0);
  await page.locator('.nt-app-shell__menu-toggle').click();
  await expect(page.locator('#demo-sidebar-panel')).toHaveAttribute('data-state', 'open');
  await page.evaluate(() => window.fixture.shell.destroy());
  expect(await page.evaluate(() => window.fixture.leaked())).toEqual([]);
  await expect(page.locator('#shell-root')).toBeEmpty();
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
  await page.evaluate(() => window.fixture.shell.destroy());
});

test('runtime update: same structure updates in place, slot content survives a structural change', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'banner');
  await page.evaluate(() => { window.sidebarBefore = window.fixture.shell.sidebar; });
  await page.evaluate(() => window.fixture.shell.update({ ...window.fixture.options, labels: { skipLink: 'Zum Inhalt' }, sidebar: { ...window.fixture.options.sidebar, labels: { navigation: 'Arbeitsbereich' } } }));
  await expect(page.locator('[data-nt-shell-skip]')).toHaveText('Zum Inhalt');
  await expect(page.locator('nav.nt-sidebar')).toHaveAttribute('aria-label', 'Arbeitsbereich');
  expect(await page.evaluate(() => window.fixture.shell.sidebar === window.sidebarBefore)).toBe(true);
  await page.evaluate(() => window.fixture.shell.update({ ...window.fixture.options, footer: null }));
  await expect(page.locator('footer')).toHaveCount(0);
  await expect(page.locator('.fixture-banner')).toHaveText('Example announcement');
  await expect(page.locator('#demo-shell-main h1')).toHaveText('Reports');
  expect(await page.evaluate(() => document.querySelectorAll('#demo-shell-main h1').length)).toBe(1);
});

test.describe('visual snapshots', () => {
  for (const theme of ['light', 'dark', 'high-contrast']) {
    for (const dir of ['ltr', 'rtl']) {
      test(`${theme} ${dir}`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 720 });
        await load(page, `dir=${dir}`, theme);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('#shell-root')).toHaveScreenshot(`app-shell-composed-${theme}-${dir}.png`, {
          animations: 'disabled',
          threshold: 0.3,
          maxDiffPixelRatio: 0.04,
        });
      });
    }
  }
});
