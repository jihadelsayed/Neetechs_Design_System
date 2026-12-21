import { test, expect } from '@playwright/test';

for (const width of [390, 768, 1440]) {
  test(`logical toast placement uses existing UI tokens at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/tests/accessibility/gallery.html');
    await page.setContent(`<!doctype html><html lang="en" dir="ltr"><head>
      <link rel="stylesheet" href="/dist/index.css">
      </head><body>
      <main><h1>Shared feedback fixture</h1></main>
      <div class="nt-toast-viewport nt-toast-viewport--top-end">
        <article class="nt-toast nt-toast--info" role="status" data-state="open">Ready</article>
      </div>
      </body></html>`);
    const viewport = page.locator('.nt-toast-viewport');
    await expect(page.getByRole('status')).toHaveText('Ready');
    await expect(viewport).toHaveCSS('position', 'fixed');
    await page.evaluate(() => document.fonts.ready);
    const ltr = await viewport.boundingBox();
    expect(ltr.x + ltr.width).toBeLessThan(width);
    const before = await page.screenshot({ animations: 'disabled' });
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    const rtl = await viewport.boundingBox();
    expect(Math.abs(rtl.x - (width - ltr.x - ltr.width))).toBeLessThan(1);
    expect(rtl.y).toBe(ltr.y);
    await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
    const restored = await page.screenshot({ animations: 'disabled' });
    expect(restored.equals(before)).toBe(true);
  });
}
