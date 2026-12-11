import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Configurable footer in a real browser: container-query layout at three
// widths in LTR and RTL, routing hand-off, actions, slots, variants, themes and axe.

async function load(page, query = '', theme = 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/tests/pages/footer-configurable.html${query ? `?${query}` : ''}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((t) => document.documentElement.setAttribute('data-nt-theme', t), theme);
}

const footer = (page) => page.locator('#demo-footer');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const box = async (locator) => locator.evaluate((element) => {
  const rect = element.getBoundingClientRect();
  return { left: rect.left, right: rect.right, top: rect.top, width: rect.width };
});

test('has no axe violations in dark, light and high contrast', async ({ page }) => {
  for (const [width, theme] of [[1440, 'dark'], [768, 'light'], [320, 'high-contrast']]) {
    await page.setViewportSize({ width, height: 900 });
    await load(page, 'slots', theme);
    const results = await new AxeBuilder({ page }).include('#footer-host').analyze();
    expect(results.violations, `${width} ${theme}: ${results.violations.map(({ id, help }) => `${id}: ${help}`).join('\n')}`).toEqual([]);
  }
});

for (const dir of ['ltr', 'rtl']) {
  test(`container layout at 320, 768 and 1440 px (${dir})`, async ({ page }) => {
    // 320: one column, brand above the columns; bottom bar stacks.
    await page.setViewportSize({ width: 320, height: 900 });
    await load(page, `dir=${dir}&long`);
    const brand = footer(page).locator('.nt-footer__brand');
    const nav = footer(page).locator('.nt-footer__nav');
    expect((await box(nav)).top).toBeGreaterThan((await box(brand)).top);
    const copyright = await box(footer(page).locator('.nt-footer__copyright'));
    const legal = await box(footer(page).locator('.nt-footer__legal'));
    expect(legal.top).toBeGreaterThan(copyright.top);
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    // 768: brand and columns side by side, brand on the inline-start edge.
    await page.setViewportSize({ width: 768, height: 900 });
    await load(page, `dir=${dir}`);
    const brand768 = await box(footer(page).locator('.nt-footer__brand'));
    const nav768 = await box(footer(page).locator('.nt-footer__nav'));
    expect(Math.abs(brand768.top - nav768.top)).toBeLessThan(2);
    if (dir === 'ltr') expect(brand768.left).toBeLessThan(nav768.left);
    else expect(brand768.left).toBeGreaterThan(nav768.left);
    const bottom = await footer(page).locator('.nt-footer__bottom').evaluate((element) => getComputedStyle(element).flexDirection);
    expect(bottom).toBe('row');
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    // 1440: three columns on one row.
    await page.setViewportSize({ width: 1440, height: 900 });
    await load(page, `dir=${dir}`);
    const tops = await footer(page).locator('.nt-footer__column').evaluateAll((columns) => columns.map((column) => Math.round(column.getBoundingClientRect().top)));
    expect(tops).toHaveLength(3);
    expect(new Set(tops).size).toBe(1);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

test('the footer adapts to its container, not the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page);
  await page.evaluate(() => { document.getElementById('footer-host').style.maxWidth = '20rem'; });
  const brand = await box(footer(page).locator('.nt-footer__brand'));
  const nav = await box(footer(page).locator('.nt-footer__nav'));
  expect(nav.top).toBeGreaterThan(brand.top);
});

test('routes go through the router, actions through registered callbacks, links stay links', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page);
  await expect(footer(page).locator('[data-nt-nav-id="about"]')).toHaveAttribute('aria-current', 'page');
  await footer(page).locator('[data-nt-nav-id="billing"]').click();
  await expect(page.locator('#routed')).toHaveText('/billing');
  await expect(footer(page).locator('[data-nt-nav-id="billing"]')).toHaveAttribute('aria-current', 'page');
  await expect(footer(page).locator('[data-nt-nav-id="about"]')).not.toHaveAttribute('aria-current', /.*/);
  await footer(page).locator('[data-nt-nav-id="privacy"]').click();
  await footer(page).locator('[data-nt-nav-id="blog"]').click();
  await footer(page).locator('[data-nt-nav-id="contact"]').click();
  await footer(page).locator('.nt-footer__brand-link').click();
  const { routed, actions } = await page.evaluate(() => ({ routed: window.fixture.routed, actions: window.fixture.actions }));
  expect(routed).toEqual(['/billing', '/privacy', '/blog', '/']);
  expect(actions).toEqual(['open-contact']);
  await expect(footer(page).locator('[data-nt-nav-id="docs"]')).toHaveAttribute('target', '_blank');
  await expect(footer(page).locator('[data-nt-nav-id="mail"]')).toHaveAttribute('href', 'mailto:hello@example.test');
  expect(page.url()).toContain('footer-configurable.html');
});

test('keyboard reaches every entry with a visible focus ring', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page);
  const contact = footer(page).locator('[data-nt-nav-id="contact"]');
  await contact.focus();
  const outline = await contact.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).toBe('solid');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.fixture.actions)).toEqual(['open-contact']);
});

test('slot content and focus survive menu updates', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page, 'slots');
  for (const name of ['start', 'end', 'bottom']) await expect(footer(page).locator(`.fixture-slot--${name}`)).toHaveText(`Custom ${name} content`);
  await footer(page).locator('[data-nt-nav-id="guides"]').focus();
  await page.evaluate(() => window.fixture.engine.addItem('footer-legal', { id: 'cookies', label: 'Cookies', route: '/cookies' }));
  await expect(footer(page).locator('[data-nt-nav-id="cookies"]')).toBeVisible();
  await expect(footer(page).locator('[data-nt-nav-id="guides"]')).toBeFocused();
  await expect(page.locator('.fixture-slot')).toHaveCount(3);
});

test('variants and runtime updates', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page, 'variant=compact');
  await expect(footer(page).locator('.nt-footer__inner')).toHaveCount(0);
  await expect(footer(page).locator('.nt-footer__legal')).toBeVisible();
  await load(page);
  await page.evaluate(() => window.fixture.footer.update({ ...window.fixture.options, variant: 'raised', labels: { navigation: 'Site links' } }));
  await expect(footer(page)).toHaveClass(/nt-footer--raised/);
  await expect(footer(page).locator('nav')).toHaveAttribute('aria-label', 'Site links');
  await page.evaluate(() => window.fixture.footer.update({ enabled: false }));
  await expect(page.locator('#footer-host footer')).toHaveCount(0);
});
