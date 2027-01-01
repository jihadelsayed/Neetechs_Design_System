import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const open = async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/playground/motion.html');
  await page.waitForFunction(() => window.motionGallery?.count > 0);
  return errors;
};

test('every pattern has a demo, source, doc and platform table; no console errors', async ({ page }) => {
  const errors = await open(page);
  const count = await page.evaluate(() => window.motionGallery.count);
  expect(count).toBeGreaterThanOrEqual(10);
  const sections = page.locator('.mg-card');
  await expect(sections).toHaveCount(count);
  for (let i = 0; i < count; i += 1) {
    const s = sections.nth(i);
    await expect(s.locator('[data-demo]')).toBeVisible();
    await expect(s.locator('pre code')).not.toBeEmpty();
    await expect(s.locator('table tbody tr')).toHaveCount(5);
  }
  expect(errors).toEqual([]);
});

for (const theme of ['dark', 'light']) {
  test(`gallery has no axe violations (${theme}, rtl)`, async ({ page }) => {
    await open(page);
    await page.selectOption('#ctl-theme', theme);
    await page.selectOption('#ctl-dir', 'rtl');
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test('live demos respond: hold cancels, action succeeds after real work, heart follows saved state', async ({ page }) => {
  await open(page);
  const hold = page.locator('#pattern-hold .nt-hold');
  await hold.scrollIntoViewIfNeeded();
  const box = await hold.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(200); await page.mouse.up();
  await expect(page.locator('#pattern-hold .mg-status')).toHaveText('Cancelled');

  await page.locator('#pattern-action .nt-action').click();
  await expect(page.locator('#pattern-action .nt-action')).toHaveAttribute('data-nt-action', 'pending');
  await expect(page.locator('#pattern-action .nt-action')).toHaveAttribute('data-nt-action', 'success', { timeout: 4000 });

  await page.locator('#pattern-action [data-act=fail]').click();
  await expect(page.locator('#pattern-action .nt-action')).toHaveAttribute('data-nt-action', 'error', { timeout: 4000 });

  const heart = page.locator('#pattern-heart .nt-heart');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
});

test('reduced-motion control removes press scaling on the tap demo', async ({ page }) => {
  await open(page);
  await page.selectOption('#ctl-motion', 'reduced');
  const tap = page.locator('#pattern-tap button');
  await tap.scrollIntoViewIfNeeded();
  const b = await tap.boundingBox();
  await page.mouse.move(b.x + 5, b.y + 5); await page.mouse.down(); await page.waitForTimeout(200);
  expect(await tap.evaluate((e) => getComputedStyle(e).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  await page.mouse.up();
});

test('gallery screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await open(page);
  for (const [theme, dir] of [['dark', 'ltr'], ['light', 'rtl']]) {
    await page.selectOption('#ctl-theme', theme);
    await page.selectOption('#ctl-dir', dir);
    await page.selectOption('#ctl-motion', 'reduced');
    await page.waitForTimeout(150);
    await expect(page.locator('#pattern-pill')).toHaveScreenshot(`motion-gallery-pill-${theme}-${dir}.png`, { animations: 'disabled', threshold: 0.3, maxDiffPixelRatio: 0.04 });
    await expect(page.locator('#pattern-hold')).toHaveScreenshot(`motion-gallery-hold-${theme}-${dir}.png`, { animations: 'disabled', threshold: 0.3, maxDiffPixelRatio: 0.04 });
  }
});
