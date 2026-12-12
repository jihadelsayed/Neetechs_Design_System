import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 10 data components: tree view, breadcrumb, data-grid record mode
// and states. Fixture: tests/pages/data.html.

async function load(page, { theme = 'light', dir = 'ltr', reduced = false } = {}) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto(`/tests/pages/data.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}

test.describe('accessibility', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['high-contrast', 'ltr'], ['light', 'rtl'], ['dark', 'rtl']]) {
    test(`gallery has no axe violations: ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await load(page, { theme, dir });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }
});

test.describe('tree view', () => {
  test('uses a roving tabindex with the selected item as the entry point', async ({ page }) => {
    await load(page);
    await expect(page.locator('#tree-md')).toHaveAttribute('role', 'tree');
    await expect(page.locator('#tree-notes')).toHaveAttribute('tabindex', '0');
    await expect(page.locator('#tree-docs')).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('Tab');
    await expect(page.locator('#tree-notes')).toBeFocused();
  });

  test('arrow keys move, expand and collapse; disabled items are skipped', async ({ page }) => {
    await load(page);
    await page.locator('#tree-docs').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#tree-reports')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#tree-archive')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // skips the disabled item
    await expect(page.locator('#tree-remote')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tree-archive')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tree-2024')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#tree-archive')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#tree-archive')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#tree-2024')).toBeHidden();
    await page.keyboard.press('Home');
    await expect(page.locator('#tree-docs')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('#tree-notes')).toBeFocused();
  });

  test('left and right swap in RTL', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    await page.locator('#tree-archive').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#tree-archive')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tree-archive')).toHaveAttribute('aria-expanded', 'false');
  });

  test('Enter selects, type-ahead jumps, and pointer clicks work', async ({ page }) => {
    await load(page);
    await page.locator('#tree-docs').focus();
    await page.keyboard.press('n');
    await expect(page.locator('#tree-notes')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#tree-notes')).toHaveAttribute('aria-selected', 'true');
    await page.locator('#tree-reports > .nt-tree__row').click();
    await expect(page.locator('#tree-reports')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#tree-notes')).toHaveAttribute('aria-selected', 'false');
    await page.locator('#tree-archive .nt-tree__toggle').first().click();
    await expect(page.locator('#tree-archive')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#tree-locked > .nt-tree__row').click({ force: true });
    await expect(page.locator('#tree-locked')).toHaveAttribute('aria-selected', 'false');
    const { selected } = await page.evaluate(() => window.fixture);
    expect(selected).toEqual(['tree-notes', 'tree-reports']);
  });

  test('focus ring is drawn on the row, rows meet the target size', async ({ page }) => {
    await load(page);
    await page.keyboard.press('Tab');
    const outline = await page.locator('#tree-notes > .nt-tree__row').evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).toBe('solid');
    const height = await page.locator('#tree-notes > .nt-tree__row').evaluate((element) => element.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(39);
  });

  test('busy items show progress and reduced motion stops it', async ({ page }) => {
    await load(page, { reduced: true });
    const animation = await page.locator('#tree-remote > .nt-tree__row').evaluate((element) => getComputedStyle(element, '::after').animationName);
    expect(animation).toBe('none');
  });
});

test.describe('breadcrumb', () => {
  test('long trails collapse behind a named button and expand on request', async ({ page }) => {
    await load(page);
    const button = page.getByRole('button', { name: 'Show hidden pages' });
    await expect(button).toBeVisible();
    await expect(page.locator('#bc-long .nt-breadcrumb__item:visible')).toHaveCount(4);
    await button.click();
    await expect(page.locator('#bc-long .nt-breadcrumb__item:visible')).toHaveCount(6);
    await expect(button).toHaveCount(0);
  });

  test('ntMarkCurrent marks the longest matching link only', async ({ page }) => {
    await load(page);
    const marked = await page.evaluate(() => {
      const root = document.getElementById('bc-long');
      window.__mark = (path) => {
        const link = window.controllers && root.querySelector('a');
        void link;
      };
      return null;
    });
    void marked;
    const result = await page.evaluate(async () => {
      const { ntMarkCurrent } = await import('/dist/index.js');
      const root = document.getElementById('bc-long');
      const first = ntMarkCurrent(root, { path: '/billing/invoices/2026/q2/inv-1042/edit' })?.textContent;
      const count = root.querySelectorAll('[aria-current="page"]').length;
      const other = ntMarkCurrent(root, { path: '/billing' })?.textContent;
      const unmatched = ntMarkCurrent(root, { path: '/nowhere' });
      return { first, count, other, unmatched, left: root.querySelectorAll('[aria-current]').length };
    });
    expect(result).toEqual({ first: 'INV-1042', count: 1, other: 'Billing', unmatched: null, left: 0 });
    await expect(page.locator('#bc-short a[aria-current="page"]')).toHaveText('Billing');
  });
});

test.describe('data grid', () => {
  test('adaptive grid shows exactly one representation by its own width', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 900 });
    await load(page);
    // 20rem wide: record list only.
    await expect(page.locator('#grid-scroller')).toBeHidden();
    await expect(page.locator('#grid-records')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Invoices', exact: true })).toHaveCount(0);
    await expect(page.locator('#grid-records').getByRole('listitem')).toHaveCount(2);
    await page.locator('#grid-narrow').evaluate((element) => { element.style.inlineSize = '40rem'; });
    await expect(page.locator('#grid-scroller')).toBeVisible();
    await expect(page.locator('#grid-records')).toBeHidden();
  });

  test('states render with accessible roles', async ({ page }) => {
    await load(page);
    await expect(page.locator('#grid-loading')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#grid-error [role="alert"]')).toContainText('could not be loaded');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await load(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('visual', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'rtl'], ['high-contrast', 'ltr']]) {
    test(`data gallery ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await load(page, { theme, dir, reduced: true });
      await expect(page.locator('#gallery')).toHaveScreenshot(`data-gallery-${theme}-${dir}.png`);
    });
  }
});
