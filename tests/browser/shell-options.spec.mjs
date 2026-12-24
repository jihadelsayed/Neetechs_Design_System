import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const open = (page, query) => page.goto(`/playground/index.html?bare&${query}`);
const axe = async (page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);

for (const theme of ['dark', 'light', 'high-contrast']) {
  for (const view of ['dashboard', 'form', 'components', 'public']) {
    test(`playground ${view} ${theme} has no axe violations or overflow`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, `view=${view}&theme=${theme}&motion=reduced`);
      await expect(page.locator('h1')).toBeVisible();
      expect(await axe(page)).toEqual([]);
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
}

test('rail groups open a submenu by keyboard, and Escape returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, 'sidebar=icons');
  const trigger = page.locator('[data-nt-sidebar-flyout]').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.nt-sidebar__flyout').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('the sidebar filter narrows entries, and the width can be set by keyboard and is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, 'motion=reduced');
  const filter = page.locator('[data-nt-sidebar-filter]');
  await filter.fill('comp');
  await expect(page.locator('[data-nt-nav-id="components"]')).toBeVisible();
  await expect(page.locator('[data-nt-nav-id="agent"]')).toBeHidden();
  await filter.fill('');
  const width = () => page.locator('.nt-sidebar').evaluate((el) => el.getBoundingClientRect().width);
  const before = await width();
  await page.locator('[data-nt-sidebar-resize]').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(width).toBeGreaterThan(before);
  const after = await width();
  await page.reload();
  await expect.poll(width).toBe(after);
});

test('the language selector is a labelled menu with a filter; mirrored in Arabic', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, 'dir=rtl');
  const trigger = page.locator('#nt-header-language-trigger');
  await expect(trigger).toHaveAccessibleName(/العربية \(AR\)/);
  await trigger.click();
  await page.locator('#nt-header-language-panel [data-nt-choice-filter]').fill('swed');
  await expect(page.locator('#nt-header-language-panel [hreflang="sv"], #nt-header-language-panel :text("Svenska")').first()).toBeVisible();
  await expect(page.locator('#nt-header-language-panel :text("Deutsch")')).toBeHidden();
  expect(await axe(page)).toEqual([]);
});
