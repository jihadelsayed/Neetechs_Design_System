import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 12 page templates. Fixture: tests/pages/templates.html.
const TEMPLATES = ['list', 'detail', 'form', 'settings', 'dashboard', 'search', 'first-run'];

async function load(page, { theme = 'light', dir = 'ltr', width = 1440 } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/tests/pages/templates.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}

test.describe('accessibility', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['high-contrast', 'ltr'], ['light', 'rtl'], ['dark', 'rtl']]) {
    test(`all templates have no axe violations: ${theme} ${dir}`, async ({ page }) => {
      await load(page, { theme, dir, width: 960 });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }
});

test.describe('responsive', () => {
  for (const width of [320, 768, 1440]) {
    for (const dir of ['ltr', 'rtl']) {
      test(`no horizontal overflow at ${width}px ${dir}`, async ({ page }) => {
        await load(page, { dir, width });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
        for (const name of TEMPLATES) {
          const box = await page.locator(`#t-${name} .nt-template`).boundingBox();
          expect(box.x + box.width, `${name} template stays inside the viewport`).toBeLessThanOrEqual(width + 1);
        }
      });
    }
  }

  test('detail and search asides stack on narrow containers and sit beside the main column on wide ones', async ({ page }) => {
    await load(page, { width: 1440 });
    const pos = () => page.evaluate(() => {
      const r = (selector) => document.querySelector(selector).getBoundingClientRect();
      return {
        detailMain: r('#t-detail .nt-template__main'), detailAside: r('#t-detail .nt-template__aside'),
        searchMain: r('#t-search .nt-template__main'), searchAside: r('#t-search .nt-template__aside'),
      };
    });
    let p = await pos();
    expect(p.detailAside.left).toBeGreaterThanOrEqual(p.detailMain.right - 1); // aside at the inline end
    expect(p.searchAside.right).toBeLessThanOrEqual(p.searchMain.left + 1); // facets at the inline start
    await page.setViewportSize({ width: 600, height: 900 });
    p = await pos();
    expect(p.detailAside.top).toBeGreaterThanOrEqual(p.detailMain.bottom - 1);
    expect(p.searchMain.top).toBeGreaterThanOrEqual(p.searchAside.bottom - 1);
  });

  test('the aside mirrors in RTL', async ({ page }) => {
    await load(page, { dir: 'rtl', width: 1440 });
    const p = await page.evaluate(() => ({
      main: document.querySelector('#t-detail .nt-template__main').getBoundingClientRect(),
      aside: document.querySelector('#t-detail .nt-template__aside').getBoundingClientRect(),
    }));
    expect(p.aside.right).toBeLessThanOrEqual(p.main.left + 1);
  });

  test('dashboard grid fits more columns as the container widens', async ({ page }) => {
    const columns = () => page.evaluate(() => getComputedStyle(document.querySelector('#t-dashboard .nt-template__grid')).gridTemplateColumns.split(' ').length);
    await load(page, { width: 320 });
    expect(await columns()).toBe(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(await columns()).toBeGreaterThanOrEqual(3);
  });
});

test.describe('structure', () => {
  test('every template has a labelled landmark or heading and one page h1', async ({ page }) => {
    await load(page);
    await expect(page.locator('h1')).toHaveCount(1);
    for (const name of TEMPLATES) {
      await expect(page.locator(`#t-${name}`)).toHaveAttribute('aria-labelledby', /.+/);
      await expect(page.locator(`#t-${name} h2`)).toHaveCount(1);
    }
  });

  test('the form template keeps its actions reachable', async ({ page }) => {
    await load(page, { width: 320 });
    const position = await page.locator('#t-form .nt-template__footer').evaluate((element) => getComputedStyle(element).position);
    expect(position).toBe('sticky');
  });

  test('search results announce their count', async ({ page }) => {
    await load(page);
    await expect(page.getByRole('status')).toHaveText(/2 results/);
  });
});

test.describe('visual', () => {
  for (const [theme, dir, width] of [['light', 'ltr', 1440], ['dark', 'rtl', 768], ['high-contrast', 'ltr', 320]]) {
    test(`templates ${theme} ${dir} ${width}`, async ({ page }) => {
      await load(page, { theme, dir, width });
      await expect(page.locator('#gallery')).toHaveScreenshot(`templates-${theme}-${dir}-${width}.png`);
    });
  }
});
