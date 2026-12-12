import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 15: AI, calendar and company modules that had no browser page.
async function load(page, { theme = 'light', dir = 'ltr', width = 960 } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/tests/pages/domain-ai.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}

for (const [theme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['high-contrast', 'ltr'], ['light', 'rtl'], ['dark', 'rtl']]) {
  test(`no axe violations: ${theme} ${dir}`, async ({ page }) => {
    await load(page, { theme, dir });
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.slice(0, 3).map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
  });
}

test('no horizontal overflow at 320px', async ({ page }) => {
  await load(page, { width: 320 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

for (const [theme, dir] of [['light', 'ltr'], ['dark', 'rtl']]) {
  test(`visual ${theme} ${dir}`, async ({ page }) => {
    await load(page, { theme, dir });
    await expect(page.locator('#gallery')).toHaveScreenshot(`domain-ai-${theme}-${dir}.png`);
  });
}
