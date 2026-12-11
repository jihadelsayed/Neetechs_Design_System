import { expect, test } from '@playwright/test';

// Computed-value checks for the Phase 2 token contract: identity defaults,
// customization properties, brand colors, corner style and the precedence
// of high contrast over brand.

async function load(page, { contrast = 'no-preference' } = {}) {
  await page.emulateMedia({ contrast, forcedColors: 'none', reducedMotion: 'reduce' });
  await page.goto('/tests/pages/tokens.html');
}

const style = (page, selector, property) =>
  page.locator(selector).evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop).trim(), property);

const setRoot = (page, attrs, props = {}) =>
  page.evaluate(([attrs, props]) => {
    const root = document.documentElement;
    for (const [name, value] of Object.entries(attrs)) {
      if (value === null) root.removeAttribute(name);
      else root.setAttribute(name, value);
    }
    for (const [name, value] of Object.entries(props)) root.style.setProperty(name, value);
  }, [attrs, props]);

test('default identity resolves the documented values', async ({ page }) => {
  await load(page);
  expect(await style(page, '#card', 'background-color')).toBe('rgb(22, 28, 42)');
  expect(await style(page, '#mark', 'background-color')).toBe('rgb(17, 22, 34)');
  expect(await style(page, '#mark', 'color')).toBe('rgb(245, 158, 11)');
  expect(await style(page, '#primary', 'border-top-left-radius')).toBe('8px');
  expect(await style(page, '#card', 'border-top-left-radius')).toBe('16px');
  expect(await style(page, 'html', '--nt-header-height')).toBe('4rem');
  expect(await style(page, 'html', '--nt-sidebar-width')).toBe('16rem');
});

test('dark orange accent uses the amber primitives', async ({ page }) => {
  await load(page);
  await setRoot(page, { 'data-nt-accent': 'orange' });
  expect(await style(page, '#primary', 'background-color')).toBe('rgb(245, 158, 11)');
});

test('nested theme scopes re-resolve component color tokens', async ({ page }) => {
  await load(page);
  expect(await style(page, '#nested-card', 'background-color')).toBe('rgb(255, 255, 255)');
  expect(await style(page, '#card', 'background-color')).toBe('rgb(22, 28, 42)');
});

test('layout and typography customization properties apply without source changes', async ({ page }) => {
  await load(page);
  await setRoot(page, {}, { '--nt-font-heading': 'Georgia, serif', '--nt-card-radius': '2px' });
  expect(await style(page, '#heading', 'font-family')).toContain('Georgia');
  expect(await style(page, '#main', 'font-family')).not.toContain('Georgia');
  expect(await style(page, '#card', 'border-top-left-radius')).toBe('2px');
});

test('corner style presets scale radius roles but keep pills', async ({ page }) => {
  await load(page);
  expect(await style(page, '#square-button', 'border-top-left-radius')).toBe('0px');
  expect(await style(page, '#square-badge', 'border-top-left-radius')).toBe('9999px');
  await setRoot(page, { 'data-nt-radius': 'large' });
  expect(await style(page, '#primary', 'border-top-left-radius')).toBe('12px');
  expect(await style(page, '#card', 'border-top-left-radius')).toBe('24px');
});

for (const theme of ['dark', 'light']) {
  test(`brand primary drives actions and focus in ${theme}`, async ({ page }) => {
    await load(page);
    await setRoot(page, { 'data-nt-theme': theme, 'data-nt-brand': '' }, { '--nt-brand-primary': '#0f766e', '--nt-brand-accent': '#7c3aed' });
    expect(await style(page, '#primary', 'background-color')).toBe('rgb(15, 118, 110)');
    expect(await style(page, '#primary', 'color')).toBe('rgb(255, 255, 255)');
    expect(await style(page, 'html', '--nt-focus-ring')).not.toBe('');
    const hover = await page.locator('#primary').evaluate((el) => {
      const probe = document.createElement('i');
      probe.style.color = 'var(--nt-action-primary-hover)';
      el.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    expect(hover).not.toBe('rgb(15, 118, 110)');
    const badge = await style(page, '#badge', 'color');
    expect(badge).not.toBe('');
  });
}

test('without data-nt-brand the brand properties are ignored', async ({ page }) => {
  await load(page);
  await setRoot(page, {}, { '--nt-brand-primary': '#0f766e' });
  expect(await style(page, '#primary', 'background-color')).not.toBe('rgb(15, 118, 110)');
});

test('explicit high contrast wins over brand colors', async ({ page }) => {
  await load(page);
  await setRoot(page, { 'data-nt-brand': '', 'data-nt-contrast': 'high' }, { '--nt-brand-primary': '#0f766e' });
  expect(await style(page, '#primary', 'background-color')).not.toBe('rgb(15, 118, 110)');
  expect(await style(page, 'html', '--nt-focus-ring')).toBe(await style(page, 'html', '--nt-text-primary'));
});

test('prefers-contrast: more wins over brand focus colors', async ({ page }) => {
  await load(page, { contrast: 'more' });
  await setRoot(page, { 'data-nt-brand': '' }, { '--nt-brand-primary': '#0f766e' });
  expect(await style(page, 'html', '--nt-focus-ring')).toBe(await style(page, 'html', '--nt-text-primary'));
});

test('forced colors disable the brand layer', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/tests/pages/tokens.html');
  await setRoot(page, { 'data-nt-brand': '' }, { '--nt-brand-primary': '#0f766e' });
  expect(await style(page, 'html', '--nt-accent')).not.toBe('#0f766e');
});
