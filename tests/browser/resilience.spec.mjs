import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 13: cross-cutting responsive, accessibility and RTL checks.
// Fixture: tests/pages/resilience.html (Arabic, long labels, mixed bidi).

async function load(page, { theme = 'light', dir = 'rtl', width = 960, reduced = true } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto(`/tests/pages/resilience.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}

test.describe('Arabic fixtures', () => {
  for (const [theme, dir] of [['light', 'rtl'], ['dark', 'rtl'], ['high-contrast', 'rtl'], ['light', 'ltr']]) {
    test(`no axe violations: ${theme} ${dir}`, async ({ page }) => {
      await load(page, { theme, dir });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }

  for (const width of [320, 640]) {
    test(`long Arabic labels and mixed bidi do not overflow at ${width}px`, async ({ page }) => {
      await load(page, { width });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('200% text size does not clip controls at 1280px', async ({ page }) => {
    await load(page, { width: 1280 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const clipped = await page.evaluate(() => [...document.querySelectorAll('.nt-button, .nt-input, .nt-badge, .nt-pagination__button')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1).map((element) => element.className));
    expect(clipped).toEqual([]);
  });

  test('directional chevrons mirror in RTL and point back in LTR', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    await page.locator('#dd-billing').click();
    const rtl = await page.locator('.nt-drilldown__back').evaluate((element) => getComputedStyle(element, '::before').transform);
    await load(page, { dir: 'ltr' });
    await page.locator('#dd-billing').click();
    const ltr = await page.locator('.nt-drilldown__back').evaluate((element) => getComputedStyle(element, '::before').transform);
    expect(rtl).not.toBe(ltr);
  });
});

test.describe('drill-down navigation', () => {
  test('opens a level, announces it, moves focus, and Back restores focus to the branch', async ({ page }) => {
    await load(page, { width: 390 });
    const title = page.locator('.nt-drilldown__title');
    await expect(title).toHaveText('القائمة الرئيسية');
    await expect(page.locator('.nt-drilldown__back')).toBeHidden();
    await page.locator('#dd-billing').click();
    await expect(title).toHaveText(/الفوترة/);
    await expect(page.locator('#dd-billing')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('link', { name: /الفواتير/ })).toBeFocused();
    await expect(page.getByRole('link', { name: 'لوحة التحكم' })).toBeHidden();
    await page.getByRole('button', { name: 'رجوع' }).click();
    await expect(title).toHaveText('القائمة الرئيسية');
    await expect(page.locator('#dd-billing')).toBeFocused();
    await expect(page.locator('#dd-billing')).toHaveAttribute('aria-expanded', 'false');
  });

  test('keyboard: Enter opens, Escape goes up one level, nested levels stack', async ({ page }) => {
    await load(page, { width: 390 });
    await page.locator('#dd-billing').focus();
    await page.keyboard.press('Enter');
    await page.locator('#dd-reports').focus();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.controllers.drill.depth)).toBe(2);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => window.controllers.drill.depth)).toBe(1);
    await expect(page.locator('#dd-reports')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#dd-billing')).toBeFocused();
    await page.evaluate(() => window.controllers.drill.reset());
    expect(await page.evaluate(() => window.controllers.drill.depth)).toBe(0);
  });

  test('targets meet the touch size', async ({ page }) => {
    await load(page, { width: 390 });
    const heights = await page.locator('.nt-drilldown__link:visible').evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(43);
  });
});

test.describe('focus-visible on cards and slots', () => {
  for (const [name, host, inner] of [
    ['resource card', '#rc', null],
    ['AI approval card', '#aac', '#aac-change'],
    ['AI proposal card', '#apc', '#apc-item'],
    ['day slice slot', null, '#ds-slot'],
  ]) {
    test(`${name} shows a keyboard focus ring`, async ({ page }) => {
      await load(page);
      for (const selector of [host, inner].filter(Boolean)) {
        await page.locator(selector).focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        const style = await page.locator(selector).evaluate((element) => {
          const computed = getComputedStyle(element);
          return { style: computed.outlineStyle, width: computed.outlineWidth };
        });
        expect(style.style, selector).toBe('solid');
        expect(parseFloat(style.width), selector).toBeGreaterThan(0);
      }
    });
  }
});

test.describe('bottom sheets', () => {
  test('stays above the on-screen keyboard and keeps its footer reachable', async ({ page }) => {
    await load(page, { width: 390 });
    await page.locator('#open-sheet').click();
    await expect(page.locator('#sheet')).toBeVisible();
    const base = await page.locator('#sheet').evaluate((element) => element.getBoundingClientRect().bottom);
    await page.evaluate(() => document.documentElement.style.setProperty('--nt-keyboard-inset', '300px'));
    const raised = await page.locator('#sheet').evaluate((element) => ({ bottom: element.getBoundingClientRect().bottom, height: element.getBoundingClientRect().height }));
    expect(raised.bottom).toBeLessThanOrEqual(base - 290);
    await expect(page.locator('#sheet-save')).toBeInViewport();
    expect(raised.height).toBeLessThanOrEqual(900 - 300);
  });

  test('safe-area padding is applied to the footer', async ({ page }) => {
    await load(page, { width: 390 });
    await page.locator('#open-sheet').click();
    const padding = await page.locator('#sheet .nt-drawer__footer').evaluate((element) => parseFloat(getComputedStyle(element).paddingBottom));
    expect(padding).toBeGreaterThanOrEqual(16);
  });
});

test.describe('visual', () => {
  for (const [theme, dir, width] of [['light', 'rtl', 390], ['dark', 'rtl', 960]]) {
    test(`resilience fixtures ${theme} ${dir} ${width}`, async ({ page }) => {
      await load(page, { theme, dir, width });
      await expect(page.locator('#gallery')).toHaveScreenshot(`resilience-${theme}-${dir}-${width}.png`);
    });
  }
});

test.describe('keyboard-only shell walkthrough', () => {
  for (const dir of ['ltr', 'rtl']) {
    test(`Tab visits the skip link, sidebar, header and footer in DOM order with a visible focus ring (${dir})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/tests/pages/app-shell-composed.html?dir=${dir}`);
      await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
      // The sidebar shows the brand here, which was this header's only control.
      await page.evaluate(() => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'nt-button', textContent: 'Create' });
        document.querySelector('.nt-app-shell__header .nt-header__right').append(button);
      });
      const stops = [];
      for (let step = 0; step < 10; step += 1) {
        await page.keyboard.press('Tab');
        // Past the last control the focus leaves the page.
        if (await page.evaluate(() => document.activeElement === document.body)) break;
        stops.push(await page.evaluate(() => {
          const element = document.activeElement;
          const computed = getComputedStyle(element);
          let region = 'other';
          if (element.closest('.nt-skip-link')) region = 'skip';
          else if (element.closest('.nt-app-shell__sidebar, [aria-label="Sidebar"]')) region = 'sidebar';
          else if (element.closest('.nt-app-shell__header')) region = 'header';
          else if (element.closest('footer, .nt-footer')) region = 'footer';
          return {
            region,
            ring: (computed.outlineStyle !== 'none' && parseFloat(computed.outlineWidth) > 0) || computed.boxShadow !== 'none',
            name: (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30),
          };
        }));
      }
      expect(stops[0].region).toBe('skip');
      expect(stops.filter((stop) => !stop.ring).map((stop) => stop.name), 'every focus stop has a visible indicator').toEqual([]);
      const order = [...new Set(stops.map((stop) => stop.region))];
      expect(order.slice(0, 4)).toEqual(['skip', 'sidebar', 'header', 'footer']);
      // Shift+Tab walks back without getting stuck.
      const before = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
      await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80))).not.toBe(before);
    });
  }
});
