import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 13 acceptance: axe reports zero violations on every test page, in LTR and RTL.
const PAGES = [
  'account', 'actions-overlays', 'app-shell-composed', 'appearance', 'data', 'footer-configurable', 'forms',
  'glass', 'header-configurable', 'navigation', 'overlays', 'patterns', 'sidebar-configurable', 'site-chrome',
  'templates', 'tokens', 'unified-header', 'workspace', 'resilience', 'domain-ai',
];

for (const name of PAGES) {
  for (const dir of ['ltr', 'rtl']) {
    test(`${name}: no axe violations (${dir})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/tests/pages/${name}.html?dir=${dir}`);
      await page.waitForLoadState('networkidle');
      await page.evaluate((value) => {
        document.documentElement.dir = value;
        document.documentElement.lang = value === 'rtl' ? 'ar' : 'en';
      }, dir);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.slice(0, 4).map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }
}
