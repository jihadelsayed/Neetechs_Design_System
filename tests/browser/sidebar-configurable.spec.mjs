import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Configurable sidebar in a real browser: variants, collapse, drawer, keyboard,
// routing hand-off, actions, slots, persistence, RTL, themes and axe.

async function load(page, query = '', theme = 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/tests/pages/sidebar-configurable.html${query ? `?${query}` : ''}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((t) => document.documentElement.setAttribute('data-nt-theme', t), theme);
}

const frame = (page) => page.locator('#demo-sidebar');
const panel = (page) => page.locator('#demo-sidebar-panel');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const width = (locator) => locator.evaluate((element) => element.getBoundingClientRect().width);

test('has no axe violations expanded, collapsed and as an open drawer', async ({ page }) => {
  for (const [viewport, theme, setup] of [[1280, 'dark', null], [1280, 'light', 'collapse'], [390, 'dark', 'open']]) {
    await page.setViewportSize({ width: viewport, height: 800 });
    await load(page, '', theme);
    if (setup === 'collapse') await page.evaluate(() => window.fixture.sidebar.setCollapsed(true));
    if (setup === 'open') await page.locator('#menu-toggle').click();
    const results = await new AxeBuilder({ page }).include('#sidebar-host').analyze();
    expect(results.violations, `${viewport} ${theme}: ${results.violations.map(({ id, help }) => `${id}: ${help}`).join('\n')}`).toEqual([]);
  }
});

test('desktop: configurable width, independent scroll, active trail and no overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await load(page);
  await expect(frame(page)).toBeVisible();
  // Default: the --nt-sidebar-width token (16rem).
  expect(Math.round(await width(frame(page)))).toBe(256);
  await load(page, 'width=18rem');
  expect(Math.round(await width(frame(page)))).toBe(288);
  await expect(page.locator('[data-nt-nav-id="access"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.nt-sidebar__group-trigger[data-nt-nav-id="projects"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.nt-sidebar__bottom')).toBeInViewport();
  const nav = await page.locator('.nt-sidebar__nav').evaluate((element) => getComputedStyle(element).overflowY);
  expect(nav).toBe('auto');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('collapse to the rail: width, titles, persisted preference, focus kept', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  const control = page.locator('[data-nt-sidebar-collapse]');
  await control.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.nt-sidebar')).toHaveClass(/nt-sidebar--collapsed/);
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await expect(control).toBeFocused();
  expect(Math.round(await width(frame(page)))).toBeLessThan(100);
  await expect(page.locator('[data-nt-nav-id="home"]')).toHaveAttribute('title', 'Home');
  // Nested entries wait in the group's submenu; the group shows where the user is.
  await expect(page.locator('[data-nt-nav-id="access"]')).toBeHidden();
  await expect(page.locator('.nt-sidebar__flyout-trigger.nt-sidebar__item--trail').first()).toBeVisible();
  expect(await page.evaluate(() => window.fixture.storage.getItem('nt-sidebar:demo-sidebar:collapsed'))).toBe('1');
  // The accessible name survives the visually hidden label.
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.nt-sidebar')).not.toHaveClass(/nt-sidebar--collapsed/);
  await expect(page.locator('[data-nt-nav-id="home"]')).not.toHaveAttribute('title', /.*/);
});

test('a stored preference restores the rail; icons and rail variants start collapsed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'stored');
  await expect(page.locator('.nt-sidebar')).toHaveClass(/nt-sidebar--collapsed/);
  for (const variant of ['icons', 'rail']) {
    await load(page, `variant=${variant}`);
    await expect(page.locator('.nt-sidebar')).toHaveClass(/nt-sidebar--collapsed/);
    await expect(page.locator('[data-nt-sidebar-collapse]')).toHaveCount(0);
  }
});

test('keyboard: arrows move, expand and collapse groups through the engine', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'path=/');
  const projects = page.locator('.nt-sidebar__group-trigger[data-nt-nav-id="projects"]');
  await page.locator('[data-nt-nav-id="home"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(projects).toBeFocused();
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowRight');
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  await expect(projects).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-nt-nav-id="all"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => window.fixture.engine.region('sidebar').items.find((item) => item.id === 'projects').open)).toBe(true);
});

test('routes go through the router, actions through registered callbacks', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  await page.locator('[data-nt-nav-id="audit"]').click();
  await expect(page.locator('#routed')).toHaveText('/projects/settings/audit');
  await expect(page.locator('[data-nt-nav-id="audit"]')).toHaveAttribute('aria-current', 'page');
  await page.locator('[data-nt-nav-id="export"]').click();
  await page.locator('[data-nt-nav-id="workspace"]').click();
  await page.locator('[data-nt-sidebar-action="open-search"]').click();
  await page.locator('.nt-sidebar__brand-link').click();
  const { routed, actions } = await page.evaluate(() => ({ routed: window.fixture.routed, actions: window.fixture.actions }));
  expect(actions).toEqual(['export', 'switch-workspace', 'open-search']);
  expect(routed).toEqual(['/projects/settings/audit', '/']);
  // Disabled entries do nothing.
  await page.locator('[data-nt-nav-id="billing"]').click({ force: true });
  expect(await page.evaluate(() => window.fixture.routed.length)).toBe(2);
  expect(page.url()).toContain('sidebar-configurable.html');
});

test('mobile drawer: focus trap, Escape, focus restore, scroll lock, auto-close', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page);
  await expect(panel(page)).toBeHidden();
  const toggle = page.locator('#menu-toggle');
  await toggle.click();
  await expect(panel(page)).toHaveAttribute('data-state', 'open');
  await expect(panel(page)).toHaveAttribute('role', 'dialog');
  await expect(panel(page)).toBeVisible();
  await expect(page.locator('#demo-sidebar-backdrop')).toBeVisible();
  await expect(page.locator('.nt-sidebar__close')).toBeVisible();
  await expect(page.locator('[data-nt-sidebar-collapse]')).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow + getComputedStyle(document.body).overflow)).toContain('hidden');
  await expect.poll(() => page.evaluate(() => document.getElementById('demo-sidebar-panel').contains(document.activeElement))).toBe(true);
  for (let i = 0; i < 30; i += 1) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.getElementById('demo-sidebar-panel').contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveAttribute('data-state', 'closed');
  await expect(toggle).toBeFocused();
  // Outside click closes.
  await toggle.click();
  await page.locator('#demo-sidebar-backdrop').click({ position: { x: 370, y: 400 } });
  await expect(panel(page)).toHaveAttribute('data-state', 'closed');
  // Navigation closes the drawer.
  await toggle.click();
  await page.locator('[data-nt-nav-id="audit"]').click();
  await expect(panel(page)).toHaveAttribute('data-state', 'closed');
  await expect(page.locator('#routed')).toHaveText('/projects/settings/audit');
  const states = await page.evaluate(() => window.fixture.states.map((state) => state.open));
  expect(states).toEqual([true, false, true, false, true, false]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('drawer survives a menu update while open', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page);
  await page.locator('#menu-toggle').click();
  await page.evaluate(() => window.fixture.engine.setBadge('sidebar', 'projects', { value: 9, label: '9 open projects' }));
  await expect(page.locator('.nt-sidebar__group-trigger[data-nt-nav-id="projects"] .nt-sr-only')).toHaveText('9 open projects');
  await expect(panel(page)).toHaveAttribute('data-state', 'open');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveAttribute('data-state', 'closed');
  expect(await page.evaluate(() => window.fixture.states.map((state) => state.open))).toEqual([true, false]);
});

test('drawer variant is off-canvas at desktop widths too', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'variant=drawer');
  await expect(panel(page)).toBeHidden();
  await page.locator('#menu-toggle').click();
  await expect(panel(page)).toBeVisible();
  await page.locator('.nt-sidebar__close').click();
  await expect(panel(page)).toHaveAttribute('data-state', 'closed');
});

test('end position and RTL place the sidebar on the logical edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const left = async () => (await panel(page).boundingBox()).x;
  await load(page, 'position=end&variant=fixed');
  expect(await left()).toBeGreaterThan(900);
  await load(page, 'variant=fixed&dir=rtl');
  expect(await left()).toBeGreaterThan(900);
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page, 'position=end');
  await page.locator('#menu-toggle').click();
  await expect(panel(page)).toBeVisible();
  const box = await panel(page).boundingBox();
  expect(Math.round(box.x + box.width)).toBe(390);
});

test('long labels truncate without overflow; slot content survives re-renders', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page, 'long&slots');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const fits = await page.locator('.nt-sidebar__item-label').evaluateAll((labels) => labels.every((label) => label.getBoundingClientRect().right <= label.closest('.nt-sidebar').getBoundingClientRect().right + 1));
  expect(fits).toBe(true);
  await expect(page.locator('.fixture-slot')).toHaveText('Custom footer content');
  await page.evaluate(() => window.fixture.engine.setRoute('/'));
  await page.evaluate(() => window.fixture.sidebar.setCollapsed(true));
  await expect(page.locator('.fixture-slot')).toHaveCount(1);
});

test('runtime update and auto-collapse on tablet widths', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await load(page);
  await page.evaluate(() => window.fixture.sidebar.update({ ...window.fixture.options, variant: 'compact', position: 'end', labels: { navigation: 'Workspace' } }));
  await expect(frame(page)).toHaveClass(/nt-sidebar-frame--compact/);
  await expect(page.locator('nav.nt-sidebar')).toHaveAttribute('aria-label', 'Workspace');
  await page.setViewportSize({ width: 1100, height: 800 });
  await load(page, 'auto=xl');
  await expect(page.locator('.nt-sidebar')).toHaveClass(/nt-sidebar--collapsed/);
  await page.locator('[data-nt-sidebar-collapse]').click();
  await expect(page.locator('.nt-sidebar')).not.toHaveClass(/nt-sidebar--collapsed/);
  expect(await page.evaluate(() => window.fixture.storage.getItem('nt-sidebar:demo-sidebar:collapsed'))).toBeNull();
});
