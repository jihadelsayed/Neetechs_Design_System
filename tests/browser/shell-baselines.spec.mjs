import { expect, test } from '@playwright/test';

// F-19: visual baselines for the header, sidebar and footer pages.
// Generated from the implementation: regression guards, not proof of design.
const PAGES = ['header-configurable', 'sidebar-configurable', 'footer-configurable'];

for (const name of PAGES) {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'rtl']]) {
    test(`${name} baseline ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/tests/pages/${name}.html?dir=${dir}`);
      await page.waitForLoadState('networkidle');
      await page.evaluate(([value, direction]) => {
        document.documentElement.setAttribute('data-nt-theme', value);
        document.documentElement.dir = direction;
      }, [theme, dir]);
      await expect(page).toHaveScreenshot(`${name}-${theme}-${dir}.png`, { maxDiffPixelRatio: 0.01 });
    });
  }
}
