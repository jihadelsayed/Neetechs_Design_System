import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Navigation engine presentations in a real browser: keyboard, focus,
// routing hand-off, actions, context menu, RTL, themes and axe.

async function load(page, { path, theme = 'dark', dir } = {}) {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/tests/pages/navigation.html${path ? `?path=${encodeURIComponent(path)}` : ''}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate(([t, d]) => {
    document.documentElement.setAttribute('data-nt-theme', t);
    if (d) document.documentElement.setAttribute('dir', d);
  }, [theme, dir]);
}

const tree = (page) => page.locator('#tree-host');
const fixture = (page, key) => page.evaluate((k) => window.navFixture[k], key);

test('has no axe violations in dark and light themes', async ({ page }) => {
  for (const theme of ['dark', 'light']) {
    await load(page, { theme });
    const results = await new AxeBuilder({ page }).include('#main').analyze();
    expect(results.violations, `${theme}: ${results.violations.map(({ id, help }) => `${id}: ${help}`).join('\n')}`).toEqual([]);
  }
});

test('active entry and its parents are marked and expanded', async ({ page }) => {
  await load(page);
  const current = tree(page).locator('[aria-current="page"]');
  await expect(current).toHaveText('General');
  await expect(tree(page).locator('[data-nt-nav-id="projects"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(tree(page).locator('[data-nt-nav-id="settings"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(tree(page).locator('[data-nt-nav-id="settings"]')).toHaveClass(/nt-nav__link--trail/);
  await expect(page.locator('#crumb-host [aria-current="page"]')).toHaveText('General');
  await expect(page.locator('#bar-host .nt-navbar__item--active')).toHaveCount(1);
});

test('arrow keys move through entries; inline keys expand and collapse', async ({ page }) => {
  await load(page, { path: '/' });
  const projects = tree(page).locator('[data-nt-nav-id="projects"]');
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await tree(page).locator('[data-nt-nav-id="home"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(projects).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  await expect(projects).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tree(page).locator('[data-nt-nav-id="all-projects"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('End');
  await expect(tree(page).locator('[data-nt-nav-id="signout"]')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(tree(page).locator('[data-nt-nav-id="home"]')).toBeFocused();
});

test('RTL swaps the inline expand and collapse keys', async ({ page }) => {
  await load(page, { path: '/', dir: 'rtl' });
  const projects = tree(page).locator('[data-nt-nav-id="projects"]');
  await projects.focus();
  await page.keyboard.press('ArrowRight');
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  const box = await tree(page).locator('.nt-nav__list--nested').first().evaluate((el) => {
    const style = getComputedStyle(el);
    return { right: style.borderRightWidth, left: style.borderLeftWidth };
  });
  expect(box).toEqual({ right: '1px', left: '0px' });
});

test('Enter and Space toggle groups and keep focus', async ({ page }) => {
  await load(page, { path: '/' });
  const projects = tree(page).locator('[data-nt-nav-id="projects"]');
  await projects.focus();
  await page.keyboard.press('Enter');
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  await expect(projects).toBeFocused();
  await page.keyboard.press('Space');
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
});

test('plain clicks go to the router; modified clicks keep browser behaviour', async ({ page }) => {
  await load(page);
  await tree(page).locator('[data-nt-nav-id="inbox"]').click();
  expect(await fixture(page, 'routed')).toEqual(['/inbox']);
  await expect(tree(page).locator('[aria-current="page"]')).toHaveText(/Inbox/);
  const opened = page.context().waitForEvent('page');
  await tree(page).locator('[data-nt-nav-id="home"]').click({ modifiers: ['Control'] });
  await (await opened).close();
  expect(await fixture(page, 'routed')).toEqual(['/inbox']);
});

test('actions run registered callbacks; disabled entries do nothing', async ({ page }) => {
  await load(page);
  await tree(page).locator('[data-nt-nav-id="signout"]').click();
  expect(await fixture(page, 'actions')).toEqual(['logout']);
  const archive = tree(page).locator('[data-nt-nav-id="archive"]');
  await expect(archive).toHaveAttribute('aria-disabled', 'true');
  await archive.click({ force: true });
  expect(await fixture(page, 'routed')).toEqual([]);
});

test('runtime badge updates re-render only the affected region', async ({ page }) => {
  await load(page);
  const footerBefore = await page.locator('#footer-host nav').evaluate((el) => { el.dataset.marker = 'kept'; return true; });
  expect(footerBefore).toBe(true);
  await page.evaluate(() => window.navFixture.nav.setBadge('sidebar', 'inbox', { value: 120, tone: 'danger', label: '120 unread' }));
  await expect(tree(page).locator('[data-nt-nav-id="inbox"] .nt-badge [aria-hidden="true"]')).toHaveText('99+');
  await expect(tree(page).locator('[data-nt-nav-id="inbox"] .nt-sr-only')).toHaveText('120 unread');
  await expect(page.locator('#footer-host nav')).toHaveAttribute('data-marker', 'kept');
});

test('header bar opens with the keyboard and Escape restores focus', async ({ page }) => {
  await load(page);
  const trigger = page.locator('#bar-host .nt-navbar__trigger[data-nt-nav-id="projects"]');
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#bar-host .nt-navbar__panel-link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('context menu opens from the keyboard, moves with arrows and restores focus', async ({ page }) => {
  await load(page);
  const target = page.locator('#context-target');
  await target.focus();
  await page.keyboard.press('Shift+F10');
  const menu = page.getByRole('menu', { name: 'Project actions' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem', { name: 'Open settings' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(target).toBeFocused();
  await target.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  expect(await fixture(page, 'actions')).toEqual(['delete']);
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('icon rail keeps accessible names and footer links announce new tabs', async ({ page }) => {
  await load(page);
  await expect(page.locator('#rail-host').getByRole('link', { name: 'Home' })).toBeVisible();
  await expect(page.locator('#rail-host .nt-nav__label').first()).toHaveCSS('position', 'absolute');
  await expect(page.locator('#footer-host').getByRole('link', { name: 'Status (opens in a new tab)' })).toHaveAttribute('rel', 'noopener noreferrer');
});

test('active styling holds in every theme, including high contrast', async ({ page }) => {
  for (const theme of ['dark', 'light', 'high-contrast']) {
    await load(page, { theme });
    const current = tree(page).locator('[aria-current="page"]');
    const indicator = await current.evaluate((el) => getComputedStyle(el, '::before').content);
    expect(indicator, theme).toBe('""');
    const colors = await current.evaluate((el) => {
      const style = getComputedStyle(el);
      return { bg: style.backgroundColor, fg: style.color };
    });
    expect(colors.bg, theme).not.toBe('rgba(0, 0, 0, 0)');
    expect(colors.fg, theme).not.toBe(colors.bg);
  }
});

test('targets meet the minimum size and the layout does not overflow at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await load(page);
  const height = await tree(page).locator('.nt-nav__link').first().evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(24);
  const width = await page.locator('#footer-host .nt-nav').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(width).toBeLessThanOrEqual(0);
});
